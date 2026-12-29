import React, { useRef, useState } from 'react';
import media from '../../domain/guides/media.json' with { type: 'json' };
function PlaybackIcon({ kind }) {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind === 'pause' ? <><path d="M8 5v14M16 5v14" strokeWidth="4" /></> : kind === 'play' ? <path d="m8 4 12 8-12 8z" fill="currentColor" stroke="none" /> : <><path d="M3 10a9 9 0 1 1 1 8M3 4v6h6" /><path d="m10 8 6 4-6 4z" fill="currentColor" stroke="none" /></>}
  </svg>;
}

// Decode the actual GIF off the main thread. A canvas gives pause/resume precise
// frame timing instead of swapping an animated <img> back to its first frame.
export default function GuidePreview({ step, guide }) {
  const clip = media[guide.id]?.[guide.steps.indexOf(step)];
  const video = useRef(null), progress = useRef(null);
  const [autoplay] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState(clip ? "loading" : "error");
  const updateProgress = () => {
    const player = video.current;
    if (player.duration) progress.current.style.transform = `scaleX(${player.currentTime / player.duration})`;
  };
  const play = () => {
    void video.current.play().catch(() => {
    });
  };
  const restart = () => {
    video.current.currentTime = 0;
    updateProgress();
    play();
};
  const toggle = () => {
    if (video.current.ended) restart();
    else if (video.current.paused) play();
    else video.current.pause();
  };
  const retry = () => {
    setStatus("loading");
    video.current.load();
  };
  return <div className="guide-preview guide-video" data-playing={playing} data-status={status}>
    <video ref={video} src={clip?.src} poster={clip?.poster} preload="auto" muted playsInline autoPlay={autoplay} disablePictureInPicture aria-label={step.title + " 사용 흐름 영상"} onLoadedData={() => setStatus("ready")} onError={() => {
    setStatus("error");
    setPlaying(false);
  }} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => {
    setPlaying(false);
    updateProgress();
  }} onTimeUpdate={updateProgress} />
    <div className="guide-video-toolbar" role="group" aria-label="가이드 화면 재생 제어">
      <button type="button" disabled={status !== "ready"} onClick={toggle} aria-label={playing ? "화면 영상 일시정지" : "화면 영상 재생"} title={playing ? "일시정지" : "재생"}>
        <PlaybackIcon kind={playing ? "pause" : "play"} />
        <span>{playing ? "일시정지" : "재생"}</span>
      </button>
      <button type="button" disabled={status !== "ready"} onClick={restart} aria-label="화면 영상 처음부터 재시작" title="처음부터 재시작">
        <PlaybackIcon kind="restart" />
        <span>처음부터</span>
      </button>
    </div>
    {status === "loading" && <span className="guide-video-status" role="status">화면 준비 중…</span>}
    {status === "error" && <div className="guide-video-status" role="status">화면을 불러오지 못했어요 <button type="button" onClick={retry}>다시 불러오기</button></div>}
    <div className="guide-video-progress" aria-hidden="true"><span ref={progress} /></div>
  </div>;
}
