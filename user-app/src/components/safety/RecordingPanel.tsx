'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  estimateDeviceStorage,
  makeEvidenceId,
  saveLocalEvidence,
} from '@/lib/evidenceStore';

type RecordingPanelProps = {
  incidentId: string | null;
  emergency?: boolean;
  autoStart?: boolean;
};

const preferredMimeTypes = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];

export const RecordingPanel: React.FC<RecordingPanelProps> = ({ incidentId, emergency = false, autoStart = false }) => {
  const [recording, setRecording] = useState(false);
  const [starting, setStarting] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [camera, setCamera] = useState<'user' | 'environment'>('environment');
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
  const [storageText, setStorageText] = useState('Checking device storage…');
  const [recordingAllowed, setRecordingAllowed] = useState(true);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef<number | null>(null);

  const mimeType = useMemo(
    () => preferredMimeTypes.find((type) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(type)) || 'video/webm',
    []
  );

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem('safespace-evidence-preferences');
      const preferences = stored ? JSON.parse(stored) as { emergencyRecording?: boolean; manualRecording?: boolean } : null;
      setRecordingAllowed(emergency ? preferences?.emergencyRecording !== false : preferences?.manualRecording !== false);
    } catch {
      setRecordingAllowed(true);
    }
    void estimateDeviceStorage().then((estimate) => {
      if (!estimate?.quota) {
        setStorageText('Device storage estimate is unavailable.');
        return;
      }
      const used = Math.round((estimate.usage || 0) / 1024 / 1024);
      const quota = Math.round(estimate.quota / 1024 / 1024);
      setStorageText(`${used} MB used of approximately ${quota} MB`);
    });
    return () => stopRecording(true);
  }, []);

  useEffect(() => {
    if (!recording) return;
    const timer = window.setInterval(() => {
      if (startedAtRef.current) setElapsed(Math.floor((Date.now() - startedAtRef.current) / 1000));
    }, 500);
    return () => window.clearInterval(timer);
  }, [recording]);

  useEffect(() => {
    if (autoStart && recordingAllowed && incidentId && !recording && !starting) void startRecording();
  }, [autoStart, incidentId, recordingAllowed]);

  const startRecording = async () => {
    if (!incidentId) {
      setError('Create or select an incident before recording evidence.');
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Video recording is not supported by this browser.');
      return;
    }
    setStarting(true);
    setError('');
    setMessage('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: camera }, audio: true });
      streamRef.current = stream;
      const devices = await navigator.mediaDevices.enumerateDevices();
      setHasMultipleCameras(devices.filter((device) => device.kind === 'videoinput').length > 1);
      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || mimeType });
        if (blob.size > 0 && incidentId) {
          void saveLocalEvidence({
            id: makeEvidenceId(),
            incidentId,
            kind: 'video',
            status: 'pending',
            name: `${emergency ? 'emergency' : 'manual'}-${new Date().toISOString()}.webm`,
            mimeType: blob.type,
            size: blob.size,
            createdAt: new Date().toISOString(),
            metadata: { emergency, durationSeconds: elapsed, camera },
            blob,
          }).then(() => setMessage('Recording preserved on this device as pending evidence.'))
            .catch(() => setError('Recording completed, but device storage could not preserve it.'));
        }
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      };
      recorderRef.current = recorder;
      startedAtRef.current = Date.now();
      setElapsed(0);
      recorder.start(1000);
      setRecording(true);
    } catch (err: any) {
      setError(err?.name === 'NotAllowedError' ? 'Camera or microphone permission was denied.' : 'Recording could not start on this device.');
    } finally {
      setStarting(false);
    }
  };

  const stopRecording = (silent = false) => {
    if (!silent) setMessage('Finishing and preserving recording…');
    if (recorderRef.current && recorderRef.current.state !== 'inactive') recorderRef.current.stop();
    recorderRef.current = null;
    setRecording(false);
    startedAtRef.current = null;
  };

  const switchCamera = () => {
    if (recording) {
      setError('Stop the current recording before switching cameras.');
      return;
    }
    setCamera((current) => (current === 'environment' ? 'user' : 'environment'));
  };

  return (
    <div className="rounded-2xl border border-border bg-bg-surface p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-white">{emergency ? 'Emergency recording' : 'Manual recording'}</p>
          <p className="mt-1 text-xs leading-relaxed text-text-secondary">
            Video stays on this device until you confirm, export, or delete it. Browser background recording is best effort only.
          </p>
        </div>
        <Badge variant={recording ? 'danger' : 'outline'}>{recording ? `REC ${elapsed}s` : 'READY'}</Badge>
      </div>
      {!recordingAllowed && <p className="rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs text-warning">Recording is disabled in Evidence & Recording Preferences.</p>}
      <div className="flex flex-wrap gap-2">
        {!recording ? (
          <Button size="sm" variant={emergency ? 'danger' : 'primary'} onClick={() => void startRecording()} isLoading={starting} disabled={!recordingAllowed}>
            Start recording
          </Button>
        ) : (
          <Button size="sm" variant="success" onClick={() => stopRecording()}>Stop and preserve</Button>
        )}
        <Button size="sm" variant="outline" onClick={switchCamera} disabled={recording || !hasMultipleCameras}>
          Camera: {camera === 'environment' ? 'Back' : 'Front'}
        </Button>
      </div>
      <p className="text-[11px] text-text-muted">{storageText}</p>
      {message && <p className="text-xs text-success">{message}</p>}
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
};
