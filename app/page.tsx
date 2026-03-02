"use client";

import { useEffect, useRef, useState } from "react";

export default function Home() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<string | null>(null);

  const [photos, setPhotos] = useState<string[]>([]);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [finalStrip, setFinalStrip] = useState<string | null>(null);
  const [selectedFrame, setSelectedFrame] = useState<string | null>(null);

  const [filter, setFilter] = useState<string>("none");

  const btn = (value: string, label: string, extra = "") => (
    <button
      onClick={() => setFilter(value)}
      className={`px-4 py-1.5 rounded-full text-sm font-medium transition 
      ${
        filter === value
          ? "bg-blue-500 text-white scale-105"
          : "bg-gray-700 hover:bg-gray-600"
      } 
      ${extra}`}
    >
      {label}
    </button>
  );


// load kamera
  const loadDevices = async () => {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const cams = devices.filter((d) => d.kind === "videoinput");
    setVideoDevices(cams);

    // auto pilih kamera pertama
    if (!selectedDevice && cams.length > 0) {
      setSelectedDevice(cams[0].deviceId);
    }
  };


  // ---------------- Camera ----------------
  const startCamera = async () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
    }

    const constraints: MediaStreamConstraints = {
      video: selectedDevice
        ? { deviceId: { exact: selectedDevice } }
        : { facingMode },
    };

    const stream = await navigator.mediaDevices.getUserMedia(constraints);

    streamRef.current = stream;

    if (videoRef.current) {
      videoRef.current.srcObject = stream;
      
      await videoRef.current.play();
      
    }
  };

  //   const startCamera = async () => {
  //   if (streamRef.current)
  //     streamRef.current.getTracks().forEach((t) => t.stop());

  //   const devices = await navigator.mediaDevices.enumerateDevices();

  //   console.log("DEVICES:", devices);

  //   const droidCam = devices.find(
  //     (d) =>
  //       d.kind === "videoinput" &&
  //       d.label.toLowerCase().includes("droidcam")
  //   );

  //   const constraints: MediaStreamConstraints = {
  //     video: droidCam
  //       ? { deviceId: { exact: droidCam.deviceId } }
  //       : { facingMode },
  //   };

  //   const stream = await navigator.mediaDevices.getUserMedia(constraints);

  //   streamRef.current = stream;

  //   if (videoRef.current) {
  //     videoRef.current.srcObject = stream;
  //     await videoRef.current.play();
  //   }
  // };

useEffect(() => {
  loadDevices();
}, []);

useEffect(() => {
  startCamera();
  return () => streamRef.current?.getTracks().forEach((t) => t.stop());
}, [selectedDevice, facingMode]);

  // ---------------- Countdown ----------------
  const runCountdown = () =>
    new Promise<void>((resolve) => {
      setCountdown(1);
      const interval = setInterval(() => {
        setCountdown((prev) => {
          if (prev === 1) {
            clearInterval(interval);
            setCountdown(null);
            resolve();
            return null;
          }
          return prev! - 1;
        });
      }, 1000);
    });

  // ---------------- Capture ----------------
  const capture = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const targetWidth = 500;
    const targetHeight = 400;
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    const videoRatio = video.videoWidth / video.videoHeight;
    const targetRatio = targetWidth / targetHeight;
    let sx = 0,
      sy = 0,
      sWidth = video.videoWidth,
      sHeight = video.videoHeight;

    if (videoRatio > targetRatio) {
      sWidth = video.videoHeight * targetRatio;
      sx = (video.videoWidth - sWidth) / 2;
    } else {
      sHeight = video.videoWidth / targetRatio;
      sy = (video.videoHeight - sHeight) / 2;
    }
    ctx.filter = filter;
    ctx.drawImage(
      video,
      sx,
      sy,
      sWidth,
      sHeight,
      0,
      0,
      targetWidth,
      targetHeight,
    );
    ctx.filter = "none";

    setPhotos((prev) => [...prev, canvas.toDataURL("image/png")]);
  };

  const takePhoto = async () => {
    setPhotos([]);
    setFinalStrip(null);
    setSelectedFrame(null);
    await startCamera();

    for (let i = 0; i < 4; i++) {
      await runCountdown();
      capture();
      await new Promise((r) => setTimeout(r, 500));
    }
  };

  // // ---------------- Generate Photostrip ----------------
  // const generateStrip = async (framePath: string) => {
  //   const canvas = document.createElement("canvas");
  //   const ctx = canvas.getContext("2d");
  //   if (!ctx) return;

  //   const width = 600;
  //   const height = 1800;
  //   canvas.width = width;
  //   canvas.height = height;

  //   // Background putih
  //   ctx.fillStyle = "white";
  //   ctx.fillRect(0, 0, width, height);

  //   // Foto
  //   for (let i = 0; i < 4; i++) {
  //     const img = new Image();
  //     img.src = photos[i];
  //     await new Promise((r) => (img.onload = r));
  //     ctx.drawImage(img, 50, 50 + i * 430, 500, 400);
  //   }

  //   //   // Frame PNG transparan
  //   const frame = new Image();
  //   frame.src = framePath;
  //   frame.crossOrigin = "anonymous"; // pastikan canvas bisa read
  //   await new Promise((r) => (frame.onload = r));
  //   ctx.drawImage(frame, 0, 0, width, height);

  //   setFinalStrip(canvas.toDataURL("image/png"));
  // };

  const generateStrip = async (framePath: string) => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = 600;
    const height = 1800;
    canvas.width = width;
    canvas.height = height;

    // 1️⃣ Background frame (FULL)
    const bg = new Image();
    bg.src = framePath;
    await new Promise((r) => (bg.onload = r));
    ctx.drawImage(bg, 0, 0, width, height);

    // 2️⃣ Clip area foto (lubang frame)
    // const holes = [
    // { x: 50, y: 160, w: 500, h: 360, r: 18 },
    // { x: 50, y: 560, w: 500, h: 360, r: 18 },
    // { x: 50, y: 960, w: 500, h: 360, r: 18 },
    // { x: 50, y: 1359.7, w: 500, h: 360, r: 18 },

    // ];

    //new premium
    const holes = [
      { x: 50, y: 260, w: 500, h: 360, r: 20 },
      { x: 50, y: 660, w: 500, h: 360, r: 20 },
      { x: 50, y: 1060, w: 500, h: 360, r: 20 },
      { x: 50, y: 1460, w: 500, h: 300, r: 20 },
    ];

    ctx.save();

    ctx.beginPath();
    holes.forEach(({ x, y, w, h, r }) => {
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
    });

    ctx.closePath();
    ctx.clip();

    // 3️⃣ Draw foto di area lubang
    for (let i = 0; i < 4; i++) {
      const img = new Image();
      img.src = photos[i];
      await new Promise((r) => (img.onload = r));

      ctx.drawImage(img, holes[i].x, holes[i].y, holes[i].w, holes[i].h);
    }

    ctx.restore();

    setFinalStrip(canvas.toDataURL("image/png"));
  };

  useEffect(() => {
    if (selectedFrame && photos.length === 4) generateStrip(selectedFrame);
  }, [selectedFrame, photos]);

  // ---------------- Reset ----------------
  const reset = async () => {
    setPhotos([]);
    setFinalStrip(null);
    setSelectedFrame(null);
    await startCamera();
  };

  return (
    <main className="min-h-screen bg-black text-white flex flex-col items-center p-4">
      <h1 className="text-2xl font-bold mb-4">📸 Photobooth 📸 </h1>

      {/* Live preview */}
      {!finalStrip && (
        <div className="relative w-full max-w-md aspect-[3/4] bg-gray-900 rounded-xl overflow-hidden">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            style={{ filter }}
            className="w-full h-full object-cover"
          />
          {countdown && (
            <div className="absolute inset-0 flex items-center justify-center text-6xl font-bold bg-black/50">
              {countdown}
            </div>
          )}
        </div>
      )}

      <canvas ref={canvasRef} className="hidden" />

      {/* Tombol Filter */}
      {!finalStrip && !countdown && (
        <div className="flex flex-wrap gap-2 mt-4 justify-center">
          {btn("none", "Normal")}
          {btn("grayscale(100%)", "BW")}
          {btn("sepia(80%)", "Vintage")}
          {btn("contrast(120%) saturate(130%)", "Pop")}
          {btn("blur(1px)", "Soft")}
          {btn(
            "brightness(108%) contrast(110%) saturate(120%) blur(0.3px)",
            "Beauty",
          )}
        </div>
      )}

      {/* Tombol Pilih Kamera */}
      {!finalStrip && (
        <div className="flex flex-wrap gap-2 mt-4 justify-center">
          <select
            value={selectedDevice ?? ""}
            onChange={(e) => setSelectedDevice(e.target.value)}
            className="bg-gray-800 text-white px-3 py-2 rounded-lg text-sm"
          >
            {videoDevices.map((d, i) => (
              <option key={i} value={d.deviceId}>
                {d.label || `Camera ${i + 1}`}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Tombol kamera */}
      {!finalStrip && (
        <div className="flex gap-3 mt-6 flex-wrap justify-center">
          <button
            onClick={takePhoto}
            className="bg-white text-black px-6 py-2 rounded-full"
          >
            Start 4 Photos
          </button>
          <button
            onClick={() =>
              setFacingMode((prev) =>
                prev === "user" ? "environment" : "user",
              )
            }
            className="bg-blue-500 px-6 py-2 rounded-full"
          >
            Switch Camera
          </button>
        </div>
      )}
      {/* Pilih frame setelah foto */}
      {photos.length === 4 && !selectedFrame && (
        <div className="flex flex-col items-center gap-3 mt-6 w-full max-w-md">
          <p className="text-lg font-semibold">Pilih Frame:</p>

          <div className="bg-[#555] px-4 py-1.5 rounded-full text-sm text-white hover:bg-[#666] transition">
            {[
              "/frame/frame.svg",
              "/frame/frame2.svg",
              "/frame/frame3.svg",
              "/frame/frame4.svg",
              "/frame/frame5.svg",
              "/frame/frame6.svg",
              "/frame/frame7.svg",
              "/frame/frame8.svg",
              "/frame/frame9.svg",
              "/frame/frame10.svg",
              "/frame/frame11.svg",
              "/frame/frame12.svg",
            ].map((src, i) => (
              <img
                key={i}
                src={src}
                alt={`Frame ${i + 1}`}
                className="w-full cursor-pointer rounded-lg border-2 border-transparent hover:border-blue-500 hover:scale-105 transition"
                onClick={() => setSelectedFrame(src)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Hasil photostrip */}
      {finalStrip && (
        <div className="flex flex-col items-center mt-6 gap-4">
          <img src={finalStrip} alt="Photostrip" className="w-64 rounded-lg" />
          <a
            href={finalStrip}
            download="photostrip.png"
            className="bg-green-500 px-6 py-2 rounded-full"
          >
            Download 2x6
          </a>
          <button onClick={reset} className="bg-red-500 px-6 py-2 rounded-full">
            Retake
          </button>
        </div>
      )}
    </main>
  );
}
