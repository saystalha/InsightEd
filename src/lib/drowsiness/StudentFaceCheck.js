'use client';

import { useEffect, useRef, useState } from 'react';
import { MODEL_URLS } from './config';
import { faceClock, LIMIT_MS } from './faceClock.mjs';

const warning = 'Your face is not visible. Please check your camera shutter, lighting, or camera position.';
export const facePrivacy = 'AI checks your face on this device. This check does not share video with your teacher. Sharing video requires your approval. Activity results are saved.';

function CheckAttempt({ cameraId, passed, retry }) {
  const preview = useRef(null);
  const [status, setStatus] = useState('Starting your private camera check…');
  const [seconds, setSeconds] = useState(60);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = preview.current;
    let closed = false;
    let stream, detector, timer, frameTimer;
    const deadline = Date.now() + LIMIT_MS;
    function stop() {
      closed = true;
      clearInterval(timer);
      clearInterval(frameTimer);
      stream?.getTracks().forEach(track => track.stop());
      video.srcObject = null;
      detector?.close();
      detector = null;
    }
    function fail(message) {
      if (closed) return;
      stop();
      setFailed(true);
      setStatus(message);
    }
    function tick() {
      if (closed) return false;
      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        fail('You have not joined. The 60-second face check expired. Check your camera and try again.');
        return false;
      }
      setSeconds(Math.ceil(remaining / 1000));
      return true;
    }
    async function start() {
      try {
        const camera = await navigator.mediaDevices.getUserMedia({
          video: cameraId ? { deviceId: { exact: cameraId } } : true, audio: false,
        });
        if (closed) {
          camera.getTracks().forEach(track => track.stop());
          return;
        }
        stream = camera;
        video.srcObject = stream;
        await video.play();
        if (closed) return;
        setStatus('Loading the face detector…');
        const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision');
        if (closed) return;
        const files = await FilesetResolver.forVisionTasks(MODEL_URLS.mediapipeWasm);
        if (closed) return;
        const model = await FaceLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath: MODEL_URLS.faceLandmarker, delegate: 'CPU' },
          runningMode: 'VIDEO', numFaces: 1,
        });
        if (closed) { model.close(); return; }
        detector = model;
        setStatus(warning);
        let previous = -1;
        frameTimer = setInterval(() => {
          if (!tick() || video.readyState < 2 || video.currentTime === previous) return;
          previous = video.currentTime;
          try {
            const face = detector.detectForVideo(video, performance.now()).faceLandmarks?.[0];
            const track = stream.getVideoTracks()[0];
            if (!face?.length || !track?.enabled || track.muted || track.readyState !== 'live' || !tick()) return;
            stop();
            passed(true);
          } catch {
            fail('The face check could not run. Please retry.');
          }
        }, 250);
      } catch {
        fail('Camera or detector unavailable. Check camera access and retry.');
      }
    }
    timer = setInterval(tick, 250);
    void start();
    return stop;
  }, [cameraId, passed]);

  return (
    <main data-private-join className="flex min-h-[100dvh] flex-col items-center justify-center gap-2 bg-[#202124] px-5 text-center text-sm text-white">
      <video ref={preview} autoPlay muted playsInline aria-hidden="true" tabIndex={-1}
        className="pointer-events-none absolute left-0 top-0 h-px w-px opacity-0" />
      <div role="status" className="flex max-w-md items-center gap-2">
        {!failed && <span aria-hidden="true" className="h-4 w-4 shrink-0 rounded-full border-2 border-[#8ab4f8] border-t-transparent motion-safe:animate-spin" />}
        {failed ? status : status === warning && seconds <= 57
          ? 'Face the camera to join. Check your lighting and camera shutter.'
          : 'Joining classroom…'}
      </div>
      <div className="flex items-center gap-4 text-xs text-[#a8c7fa]">
        {failed && <button type="button" className="py-2 font-semibold" onClick={retry}>Try again</button>}
        <button type="button" className="py-2" onClick={() => window.location.assign('/dashboard')}>Back to dashboard</button>
      </div>
    </main>
  );
}

export function StudentFaceCheck({ enabled, cameraId, children }) {
  const [passed, setPassed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  if (!enabled || passed) return children;
  return <CheckAttempt key={attempt} cameraId={cameraId} passed={setPassed} retry={() => setAttempt(n => n + 1)} />;
}

export function FaceNotice({ setFeed, onExpire }) {
  const leave = useRef(onExpire);
  const [notice, setNotice] = useState(null);
  useEffect(() => { leave.current = onExpire; }, [onExpire]);

  useEffect(() => {
    const clock = faceClock(Date.now());
    let done = false;
    function check() {
      if (done) return;
      const state = clock.read(Date.now());
      if (state.expired) {
        done = true;
        setNotice(state);
        void leave.current();
      } else if (state.warn) {
        setNotice(state);
      } else {
        setNotice(null);
      }
    }
    setFeed(visible => {
      if (done) return;
      clock.sample(Date.now(), visible);
      if (visible) check();
    });
    const timer = setInterval(check, 250);
    document.addEventListener('visibilitychange', check);
    return () => {
      done = true;
      setFeed(null);
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, [setFeed]);

  if (!notice) return null;
  return (
    <aside className="fixed left-1/2 top-16 z-[250] w-[92vw] max-w-lg -translate-x-1/2 rounded-2xl border border-amber-300/50 bg-[#302719] p-4 text-sm text-white shadow-xl">
      <p role="alert" className="font-semibold text-amber-200">
        {notice.stalled ? 'The AI camera check is not receiving frames. Check your camera and keep this tab open.' : warning}
      </p>
      <p className="my-2">{facePrivacy}</p>
      <strong>{notice.expired ? 'Leaving because the face check timed out.' : 'Automatic exit in ' + notice.seconds + 's. Face the camera to stay.'}</strong>
    </aside>
  );
}
