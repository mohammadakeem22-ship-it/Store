import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Globe,
  ImagePlus,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  uploadDataUrlAsProductImage,
  uploadProductOrCategoryImage,
} from '../utils/imageProcessor';

interface FoundGoogleImage {
  imageUrl: string;
  title: string;
  source: string;
}

interface ImagePickerCameraModalProps {
  imageUrl: string;
  onChange: (newUrl: string) => void;
  folder: 'products' | 'categories';
  label?: string;
  enableGoogleSearch?: boolean;
  itemName?: string;
  categoryName?: string;
}

export const ImagePickerCameraModal: React.FC<ImagePickerCameraModalProps> = ({
  imageUrl,
  onChange,
  folder,
  label = 'Product Photo',
  enableGoogleSearch = false,
  itemName = '',
  categoryName = '',
}) => {
  const { user, adminUnlockToken } = useStore();

  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const mobileCameraInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const lastSearchedNameRef = useRef<string>('');

  const [uploading, setUploading] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Find from Google state
  const [searchingGoogle, setSearchingGoogle] = useState(false);
  const [googleResults, setGoogleResults] = useState<FoundGoogleImage[]>([]);
  const [customSearchQuery, setCustomSearchQuery] = useState('');
  const [pickingUrl, setPickingUrl] = useState<string | null>(null);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [hasSearchedOnce, setHasSearchedOnce] = useState(false);
  const [manualSourcePicked, setManualSourcePicked] = useState(false);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopStream();
      abortRef.current?.abort();
    };
  }, []);

  // Reset search state when product name is cleared (e.g. form reset after saving)
  useEffect(() => {
    if (!itemName.trim()) {
      abortRef.current?.abort();
      setGoogleResults([]);
      setCustomSearchQuery('');
      setGoogleError(null);
      setHasSearchedOnce(false);
      setManualSourcePicked(false);
      lastSearchedNameRef.current = '';
    } else {
      setCustomSearchQuery(itemName);
    }
  }, [itemName]);

  const searchGoogleImages = useCallback(
    async (queryText: string) => {
      const trimmed = queryText.trim();
      if (!enableGoogleSearch || trimmed.length < 2 || !user || !adminUnlockToken) return;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setSearchingGoogle(true);
      setGoogleError(null);

      try {
        const idToken = await user.getIdToken();
        const res = await fetch('/api/google/find-product-images', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
            'x-admin-unlock-token': adminUnlockToken,
          },
          body: JSON.stringify({
            productName: trimmed,
            categoryName: categoryName.trim(),
          }),
          signal: controller.signal,
        });

        const data = (await res.json()) as {
          images?: FoundGoogleImage[];
          error?: string;
        };

        if (!res.ok) {
          throw new Error(data.error || 'Could not find images from Google.');
        }

        lastSearchedNameRef.current = trimmed.toLowerCase();
        setGoogleResults(Array.isArray(data.images) ? data.images : []);
        setHasSearchedOnce(true);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        setGoogleError(err instanceof Error ? err.message : 'Google image search failed.');
      } finally {
        setSearchingGoogle(false);
      }
    },
    [enableGoogleSearch, user, adminUnlockToken, categoryName]
  );

  // Auto-trigger Find from Google when typing product name and no photo is chosen yet
  useEffect(() => {
    if (!enableGoogleSearch) return;
    const trimmed = itemName.trim();
    if (trimmed.length < 2) return;
    if (imageUrl || manualSourcePicked) return;
    if (trimmed.toLowerCase() === lastSearchedNameRef.current && hasSearchedOnce) return;

    const timer = setTimeout(() => {
      searchGoogleImages(trimmed);
    }, 750);

    return () => clearTimeout(timer);
  }, [
    enableGoogleSearch,
    itemName,
    imageUrl,
    manualSourcePicked,
    hasSearchedOnce,
    searchGoogleImages,
  ]);

  const selectGoogleResult = async (resultUrl: string) => {
    if (!user || !adminUnlockToken || uploading || pickingUrl) return;
    setErrorMsg(null);
    setGoogleError(null);
    setPickingUrl(resultUrl);
    setUploading(true);

    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/google/fetch-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
          'x-admin-unlock-token': adminUnlockToken,
        },
        body: JSON.stringify({ imageUrl: resultUrl }),
      });

      const data = (await res.json()) as { dataUrl?: string; error?: string };
      if (!res.ok || !data.dataUrl) {
        throw new Error(data.error || 'Could not load selected image.');
      }

      const savedUrl = await uploadDataUrlAsProductImage(data.dataUrl, folder);
      onChange(savedUrl);
    } catch (err) {
      setGoogleError(err instanceof Error ? err.message : 'Failed to apply selected photo.');
    } finally {
      setPickingUrl(null);
      setUploading(false);
    }
  };

  const handleOpenGoogleFinder = async () => {
    const queryToUse = (customSearchQuery || itemName).trim();
    if (queryToUse.length < 2) {
      setGoogleError('Type a product name first to find photos from Google.');
      return;
    }
    setManualSourcePicked(false);
    if (imageUrl) {
      onChange('');
    }
    await searchGoogleImages(queryToUse);
  };

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setGoogleError(null);
    setManualSourcePicked(true);
    setUploading(true);
    try {
      const uploadedUrl = await uploadProductOrCategoryImage(file, folder);
      onChange(uploadedUrl);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to process image.');
    } finally {
      setUploading(false);
    }
  };

  const openLiveCamera = async () => {
    setErrorMsg(null);
    setGoogleError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      mobileCameraInputRef.current?.click();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      mobileCameraInputRef.current?.click();
    }
  };

  const captureFromVideo = async () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 720;
    canvas.height = video.videoHeight || 540;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    stopStream();
    setCameraOpen(false);

    setManualSourcePicked(true);
    setUploading(true);
    setErrorMsg(null);
    try {
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Could not capture photo.'))),
          'image/jpeg',
          0.85
        );
      });
      const uploadedUrl = await uploadProductOrCategoryImage(blob, folder);
      onChange(uploadedUrl);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Photo capture failed.');
    } finally {
      setUploading(false);
    }
  };

  const closeLiveCamera = () => {
    stopStream();
    setCameraOpen(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">{label}</span>
        {imageUrl && (
          <button
            type="button"
            onClick={() => {
              setManualSourcePicked(false);
              onChange('');
            }}
            className="text-xs font-medium text-rose-600 dark:text-rose-400 inline-flex items-center gap-1 hover:underline cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Remove photo
          </button>
        )}
      </div>

      {/* Hidden inputs for gallery & native mobile camera */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          handleFileSelected(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={mobileCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          handleFileSelected(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {imageUrl ? (
        <div className="relative rounded-2xl overflow-hidden border border-sky-200/80 dark:border-slate-700 bg-sky-50/40 dark:bg-slate-800">
          <img
            src={imageUrl}
            alt="Selected preview"
            referrerPolicy="no-referrer"
            className="w-full h-48 object-cover"
          />
          <div className="p-2.5 bg-white/95 dark:bg-slate-900/95 border-t border-sky-100 dark:border-slate-800 flex flex-wrap gap-2">
            {enableGoogleSearch && (
              <button
                type="button"
                disabled={uploading || searchingGoogle}
                onClick={handleOpenGoogleFinder}
                className="btn-flow-glass flex-1 min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Globe className="w-4 h-4 text-[#2874F0] dark:text-sky-400" />
                Find from Google
              </button>
            )}
            <button
              type="button"
              disabled={uploading}
              onClick={() => galleryInputRef.current?.click()}
              className="btn-flow-glass flex-1 min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Gallery
            </button>
            <button
              type="button"
              disabled={uploading}
              onClick={openLiveCamera}
              className="btn-flow-water flex-1 min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              Camera
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Live Find from Google Preview Grid */}
          {enableGoogleSearch && (searchingGoogle || hasSearchedOnce) && (
            <div className="rounded-2xl overflow-hidden border border-sky-300/80 dark:border-sky-700/60 bg-gradient-to-br from-sky-50/90 via-white/90 to-cyan-50/90 dark:from-slate-800/90 dark:via-slate-900/90 dark:to-sky-950/50 p-3 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2874F0] dark:text-sky-300">
                  <Globe className="w-3.5 h-3.5" />
                  {searchingGoogle
                    ? `Finding "${(customSearchQuery || itemName).trim()}" from Google...`
                    : `Google Results for "${(customSearchQuery || itemName).trim()}"`}
                </span>
                {!searchingGoogle && (
                  <button
                    type="button"
                    onClick={() => searchGoogleImages(customSearchQuery || itemName)}
                    className="text-xs font-semibold text-sky-700 dark:text-sky-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Refresh
                  </button>
                )}
              </div>

              {/* Optional quick keyword refinement bar */}
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={customSearchQuery}
                    onChange={(e) => setCustomSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        searchGoogleImages(customSearchQuery);
                      }
                    }}
                    placeholder="Refine Google image search..."
                    className="w-full min-h-[38px] pl-8 pr-2.5 rounded-lg border border-sky-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2874F0]"
                  />
                </div>
                <button
                  type="button"
                  disabled={searchingGoogle || customSearchQuery.trim().length < 2}
                  onClick={() => searchGoogleImages(customSearchQuery)}
                  className="btn-flow-water min-h-[38px] px-3 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  Search
                </button>
              </div>

              {searchingGoogle ? (
                <div className="h-36 rounded-xl bg-sky-100/70 dark:bg-slate-800 flex flex-col items-center justify-center gap-2 text-sky-700 dark:text-sky-300">
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span className="text-xs font-semibold">Searching Google product photos...</span>
                </div>
              ) : googleResults.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                  No photos found for that keyword. Try adjusting the search above, or use Gallery / Camera.
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {googleResults.map((item) => {
                    const isPicking = pickingUrl === item.imageUrl;
                    return (
                      <button
                        key={item.imageUrl}
                        type="button"
                        disabled={uploading}
                        onClick={() => selectGoogleResult(item.imageUrl)}
                        className="group relative rounded-xl overflow-hidden border border-sky-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 aspect-square hover:border-[#2874F0] hover:shadow-md transition-all cursor-pointer"
                        title={`Use "${item.title}"`}
                      >
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-slate-900/75 px-1.5 py-1 flex items-center justify-center gap-1 text-[10px] font-semibold text-white">
                          {isPicking ? (
                            <>
                              <Loader2 className="w-3 h-3 animate-spin" />
                              <span>Saving...</span>
                            </>
                          ) : (
                            <>
                              <Check className="w-3 h-3 text-sky-300" />
                              <span>Use Photo</span>
                            </>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Three Source Choices: Find from Google | Gallery | Camera */}
          <div className={`grid gap-2.5 ${enableGoogleSearch ? 'grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'}`}>
            {enableGoogleSearch && (
              <button
                type="button"
                disabled={uploading || searchingGoogle}
                onClick={handleOpenGoogleFinder}
                className="min-h-[86px] p-3 rounded-2xl border border-dashed border-sky-300 dark:border-sky-700/70 bg-sky-50/75 dark:bg-sky-950/25 hover:border-[#2874F0] hover:bg-sky-100/70 dark:hover:bg-sky-900/30 flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
              >
                {searchingGoogle ? (
                  <Loader2 className="w-5 h-5 text-[#2874F0] dark:text-sky-400 animate-spin" />
                ) : (
                  <Globe className="w-5 h-5 text-[#2874F0] dark:text-sky-400" />
                )}
                <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 text-center leading-tight">
                  Find from Google
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 text-center leading-tight">
                  Web product photo
                </span>
              </button>
            )}

            <button
              type="button"
              disabled={uploading}
              onClick={() => galleryInputRef.current?.click()}
              className="min-h-[86px] p-3 rounded-2xl border border-dashed border-sky-300/80 dark:border-slate-700 bg-white/70 dark:bg-slate-800/40 hover:border-[#2874F0] hover:bg-sky-50/50 dark:hover:bg-sky-950/20 flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <ImagePlus className="w-5 h-5 text-[#2874F0] dark:text-sky-400" />
              <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 text-center">
                {uploading && !pickingUrl ? 'Processing...' : 'Gallery'}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 text-center leading-tight">
                Device photos
              </span>
            </button>

            <button
              type="button"
              disabled={uploading}
              onClick={openLiveCamera}
              className="min-h-[86px] p-3 rounded-2xl border border-dashed border-sky-300/80 dark:border-slate-700 bg-white/70 dark:bg-slate-800/40 hover:border-emerald-500 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Camera className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 text-center">
                Camera
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 text-center leading-tight">
                Take photo
              </span>
            </button>
          </div>
        </div>
      )}

      {(errorMsg || googleError) && (
        <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
          {errorMsg || googleError}
        </p>
      )}

      {/* Live Camera Viewfinder Modal */}
      {cameraOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 rounded-3xl overflow-hidden border border-slate-700 shadow-xl">
            <div className="px-4 py-3 flex items-center justify-between border-b border-slate-800">
              <span className="text-sm font-semibold text-white">Camera Capture</span>
              <button
                type="button"
                onClick={closeLiveCamera}
                className="min-h-[40px] min-w-[40px] rounded-xl text-slate-300 hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                aria-label="Close camera"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="relative bg-black aspect-[4/3]">
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-4 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  closeLiveCamera();
                  mobileCameraInputRef.current?.click();
                }}
                className="min-h-[44px] px-4 rounded-xl bg-slate-800 text-slate-200 text-xs font-semibold hover:bg-slate-700 cursor-pointer"
              >
                System Camera
              </button>
              <button
                type="button"
                onClick={captureFromVideo}
                className="btn-flow-water flex-1 min-h-[48px] px-5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Camera className="w-5 h-5" />
                Capture Photo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
