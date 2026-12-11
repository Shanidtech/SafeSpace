'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { getUserData } from '@/lib/auth';
import { makeEvidenceId, saveLocalEvidence } from '@/lib/evidenceStore';

interface PhotoCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  incidentId: string;
  onSaved: () => void;
}

export const PhotoCaptureModal: React.FC<PhotoCaptureModalProps> = ({
  isOpen,
  onClose,
  incidentId,
  onSaved,
}) => {
  const [consentGiven, setConsentGiven] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [loadingCamera, setLoadingCamera] = useState(false);
  const [error, setError] = useState('');

  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCameraTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsStreaming(false);
    setLoadingCamera(false);
  }, []);

  const clearPreview = useCallback(() => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setCapturedBlob(null);
  }, [previewUrl]);

  const startCamera = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setError('Camera capture is not supported in this browser.');
      stopCameraTracks();
      return;
    }

    stopCameraTracks();
    setLoadingCamera(true);
    setError('');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setIsStreaming(true);
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        setHasMultipleCameras(devices.filter((d) => d.kind === 'videoinput').length > 1);
      } catch {
        setHasMultipleCameras(false);
      }
    } catch (err: any) {
      stopCameraTracks();
      setError(
        err?.name === 'NotAllowedError'
          ? 'Camera permission was denied. Please allow camera access in your browser settings.'
          : err?.name === 'NotFoundError'
          ? 'No camera device was found on this device.'
          : 'Unable to access camera.'
      );
    } finally {
      setLoadingCamera(false);
    }
  }, [facingMode, stopCameraTracks]);

  useEffect(() => {
    if (!isOpen) {
      stopCameraTracks();
      clearPreview();
      setConsentGiven(false);
      setError('');
    }
  }, [isOpen, stopCameraTracks, clearPreview]);

  useEffect(() => {
    if (isOpen && consentGiven && !capturedBlob) {
      void startCamera();
    }
  }, [isOpen, consentGiven, facingMode, capturedBlob, startCamera]);

  useEffect(() => {
    return () => {
      stopCameraTracks();
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [stopCameraTracks, previewUrl]);

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setError('Camera preview is not ready yet.');
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setError('Unable to process captured image.');
      return;
    }

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob || blob.size === 0) {
          setError('Captured photo was empty. Please try again.');
          return;
        }
        stopCameraTracks();
        setCapturedBlob(blob);
        setPreviewUrl(URL.createObjectURL(blob));
      },
      'image/jpeg',
      0.92
    );
  };

  const handleRetake = () => {
    clearPreview();
    setError('');
  };

  const handleSavePhoto = async () => {
    if (saving || !capturedBlob || capturedBlob.size === 0 || !incidentId) return;
    setSaving(true);
    setError('');

    try {
      const currentUser = getUserData();
      const nowIso = new Date().toISOString();
      await saveLocalEvidence({
        id: makeEvidenceId(),
        incidentId,
        kind: 'photo',
        status: 'pending',
        name: `photo-${nowIso.replace(/[:.]/g, '-')}.jpg`,
        mimeType: capturedBlob.type || 'image/jpeg',
        size: capturedBlob.size,
        createdAt: nowIso,
        metadata: {
          camera: facingMode,
          userId: currentUser?.id || null,
        },
        blob: capturedBlob,
      });
      clearPreview();
      onSaved();
      onClose();
    } catch (err: any) {
      setError(
        err?.name === 'QuotaExceededError'
          ? 'Device storage quota exceeded. Free up browser storage and try again.'
          : err?.message || 'Failed to save photo to device evidence.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    stopCameraTracks();
    clearPreview();
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Capture Photo Evidence" size="lg">
      <div className="space-y-4">
        {!consentGiven ? (
          <div className="p-4 rounded-xl bg-bg-elevated border border-border space-y-3">
            <p className="text-xs font-semibold text-white">Camera Permission & Consent</p>
            <p className="text-xs text-text-secondary leading-relaxed">
              Photos captured here are saved <strong>only on this device</strong> as pending evidence for the selected incident. They are never uploaded automatically or sent to AI.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={handleClose}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={() => setConsentGiven(true)}>
                Allow & Open Camera
              </Button>
            </div>
          </div>
        ) : (
          <>
            {!capturedBlob && hasMultipleCameras && (
              <div className="flex justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
                  disabled={loadingCamera}
                >
                  🔄 {facingMode === 'environment' ? 'Rear Camera' : 'Front Camera'}
                </Button>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-danger/10 border border-danger/30 text-xs text-danger">
                ⚠️ {error}
              </div>
            )}

            <div className="relative rounded-xl overflow-hidden bg-black border border-border aspect-video flex items-center justify-center">
              {capturedBlob && previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={previewUrl} alt="Captured photo preview" className="w-full h-full object-contain" />
              ) : (
                <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
              )}
              {loadingCamera && !capturedBlob && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-xs text-white">
                  Starting camera...
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              {capturedBlob ? (
                <>
                  <Badge variant="outline">{(capturedBlob.size / 1024).toFixed(1)} KB • Device-Only</Badge>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={handleRetake} disabled={saving}>
                      Retake
                    </Button>
                    <Button variant="primary" size="sm" onClick={handleSavePhoto} isLoading={saving}>
                      Save to Device Evidence
                    </Button>
                  </div>
                </>
              ) : (
                <div className="w-full flex justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={handleClose}>
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleCapturePhoto}
                    disabled={!isStreaming || loadingCamera}
                  >
                    📸 Capture Photo
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </Modal>
  );
};
