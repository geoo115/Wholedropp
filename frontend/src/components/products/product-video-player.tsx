import { useState } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize } from 'lucide-react';

interface ProductVideoPlayerProps {
    videoUrl: string;
    posterUrl?: string;
    title?: string;
    className?: string;
}

export function ProductVideoPlayer({ videoUrl, posterUrl, title, className }: ProductVideoPlayerProps) {
    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [videoRef, setVideoRef] = useState<HTMLVideoElement | null>(null);

    const togglePlay = () => {
        if (videoRef) {
            if (isPlaying) {
                videoRef.pause();
            } else {
                videoRef.play();
            }
            setIsPlaying(!isPlaying);
        }
    };

    const toggleMute = () => {
        if (videoRef) {
            videoRef.muted = !isMuted;
            setIsMuted(!isMuted);
        }
    };

    const toggleFullscreen = () => {
        if (videoRef) {
            if (videoRef.requestFullscreen) {
                videoRef.requestFullscreen();
            }
        }
    };

    return (
        <div className={`relative group rounded-2xl overflow-hidden bg-slate-900 ${className}`}>
            <video
                ref={setVideoRef}
                src={videoUrl}
                poster={posterUrl}
                className="w-full h-full object-cover"
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onClick={togglePlay}
            />

            {/* Overlay Controls */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                {/* Play/Pause Button - Center */}
                <button
                    onClick={togglePlay}
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full bg-white/20 backdrop-blur-md border-2 border-white/50 flex items-center justify-center hover:scale-110 transition-transform"
                >
                    {isPlaying ? (
                        <Pause className="h-8 w-8 text-white fill-white" />
                    ) : (
                        <Play className="h-8 w-8 text-white fill-white ml-1" />
                    )}
                </button>

                {/* Bottom Controls */}
                <div className="absolute bottom-0 left-0 right-0 p-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <button
                            onClick={toggleMute}
                            className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center hover:bg-white/30 transition-colors"
                        >
                            {isMuted ? (
                                <VolumeX className="h-5 w-5 text-white" />
                            ) : (
                                <Volume2 className="h-5 w-5 text-white" />
                            )}
                        </button>
                        {title && (
                            <span className="text-white text-sm font-medium">{title}</span>
                        )}
                    </div>
                    <button
                        onClick={toggleFullscreen}
                        className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center hover:bg-white/30 transition-colors"
                    >
                        <Maximize className="h-5 w-5 text-white" />
                    </button>
                </div>
            </div>
        </div>
    );
}
