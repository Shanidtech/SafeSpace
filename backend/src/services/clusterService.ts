import { prisma } from '../lib/prisma';

/**
 * Calculates spherical distance between two coordinates in kilometers using the Haversine formula
 */
export function calculateHaversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's mean radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

const SPATIAL_RADIUS_KM = 1.0;
const CLUSTER_THRESHOLD_DISTINCT_USERS = 4; // strictly > 3 distinct users

/**
 * Detects and recalculates active emergency clusters across all active SOS alerts
 */
export async function recalculateEmergencyClusters(): Promise<void> {
  try {
    // 1. Fetch all active emergency alerts that have GPS coordinates
    const activeAlerts = await prisma.emergencyAlert.findMany({
      where: {
        status: { in: ['CREATED', 'SENDING', 'DELIVERED', 'ACKNOWLEDGED'] },
        latitude: { not: null },
        longitude: { not: null },
      },
      select: {
        id: true,
        userId: true,
        latitude: true,
        longitude: true,
        locationName: true,
      },
    });

    if (activeAlerts.length < CLUSTER_THRESHOLD_DISTINCT_USERS) {
      // Not enough active alerts globally to form a 4-user cluster
      // Mark any previously active clusters as resolved
      await prisma.emergencyCluster.updateMany({
        where: { status: 'ACTIVE' },
        data: {
          status: 'RESOLVED',
          resolvedAt: new Date(),
        },
      });
      return;
    }

    // 2. Group alerts within 1.0 km radius
    // Each group tracks alerts and set of distinct userIds
    interface ClusterCandidate {
      alerts: typeof activeAlerts;
      distinctUserIds: Set<string>;
    }

    const clusters: ClusterCandidate[] = [];

    for (const alert of activeAlerts) {
      const lat = alert.latitude!;
      const lon = alert.longitude!;

      let addedToExisting = false;
      for (const candidate of clusters) {
        // Calculate center of candidate cluster
        const centerLat =
          candidate.alerts.reduce((sum, a) => sum + a.latitude!, 0) /
          candidate.alerts.length;
        const centerLon =
          candidate.alerts.reduce((sum, a) => sum + a.longitude!, 0) /
          candidate.alerts.length;

        const distance = calculateHaversineDistance(lat, lon, centerLat, centerLon);
        if (distance <= SPATIAL_RADIUS_KM) {
          candidate.alerts.push(alert);
          candidate.distinctUserIds.add(alert.userId);
          addedToExisting = true;
          break;
        }
      }

      if (!addedToExisting) {
        clusters.push({
          alerts: [alert],
          distinctUserIds: new Set([alert.userId]),
        });
      }
    }

    // 3. Filter candidates that meet the threshold: >= 4 distinct users
    const qualifyingClusters = clusters.filter(
      (c) => c.distinctUserIds.size >= CLUSTER_THRESHOLD_DISTINCT_USERS
    );

    // 4. Update database clusters
    const activeDbClusters = await prisma.emergencyCluster.findMany({
      where: { status: 'ACTIVE' },
      include: { alerts: true },
    });

    // Mark existing clusters that no longer meet threshold as RESOLVED
    for (const dbCluster of activeDbClusters) {
      const stillActive = qualifyingClusters.some((qc) => {
        const centerLat =
          qc.alerts.reduce((sum, a) => sum + a.latitude!, 0) / qc.alerts.length;
        const centerLon =
          qc.alerts.reduce((sum, a) => sum + a.longitude!, 0) / qc.alerts.length;
        return (
          calculateHaversineDistance(
            dbCluster.centerLat,
            dbCluster.centerLon,
            centerLat,
            centerLon
          ) <= SPATIAL_RADIUS_KM
        );
      });

      if (!stillActive) {
        await prisma.emergencyCluster.update({
          where: { id: dbCluster.id },
          data: { status: 'RESOLVED', resolvedAt: new Date() },
        });
      }
    }

    // Upsert or create qualifying clusters
    for (const qc of qualifyingClusters) {
      const centerLat =
        qc.alerts.reduce((sum, a) => sum + a.latitude!, 0) / qc.alerts.length;
      const centerLon =
        qc.alerts.reduce((sum, a) => sum + a.longitude!, 0) / qc.alerts.length;
      const userCount = qc.distinctUserIds.size;
      const locationName =
        qc.alerts.find((a) => a.locationName)?.locationName ||
        `Cluster near ${centerLat.toFixed(3)}, ${centerLon.toFixed(3)}`;

      // Check if cluster already exists near this center
      const existing = activeDbClusters.find(
        (dc) =>
          calculateHaversineDistance(dc.centerLat, dc.centerLon, centerLat, centerLon) <=
          SPATIAL_RADIUS_KM
      );

      if (existing) {
        // Update userCount and alerts
        await prisma.emergencyCluster.update({
          where: { id: existing.id },
          data: {
            userCount,
            centerLat,
            centerLon,
            locationName,
          },
        });

        // Sync junction table
        for (const alert of qc.alerts) {
          await prisma.emergencyClusterAlert.upsert({
            where: {
              clusterId_alertId: {
                clusterId: existing.id,
                alertId: alert.id,
              },
            },
            create: {
              clusterId: existing.id,
              alertId: alert.id,
            },
            update: {},
          });
        }
      } else {
        // Create new EmergencyCluster record
        const created = await prisma.emergencyCluster.create({
          data: {
            centerLat,
            centerLon,
            radiusKm: SPATIAL_RADIUS_KM,
            userCount,
            locationName,
            status: 'ACTIVE',
            alerts: {
              create: qc.alerts.map((a) => ({
                alertId: a.id,
              })),
            },
          },
        });
        console.log(`[Hotspot] New hotspot cluster created: ${created.id} with ${userCount} users`);
      }
    }
  } catch (err) {
    console.error('[Hotspot Detection Error]', err);
  }
}
