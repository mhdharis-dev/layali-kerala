"use client";

import React, { useState } from "react";
import { Upload, Loader2, X, Star, Plus } from "lucide-react";

interface MultiImageUploaderProps {
  label?: string;
  images: string[];
  onChange: (nextImages: string[]) => void;
}

export default function MultiImageUploader({
  label = "Photos (Multiple Images)",
  images,
  onChange,
}: MultiImageUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [uploadError, setUploadError] = useState("");

  const handleFilesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploading(true);
    setUploadError("");
    const uploadedUrls: string[] = [];

    try {
      for (const file of files) {
        const payload = new FormData();
        payload.append("file", file);
        const res = await fetch("/api/upload", {
          method: "POST",
          body: payload,
        });
        const data = await res.json();
        if (res.ok && data.url) {
          uploadedUrls.push(data.url);
        } else {
          setUploadError(data.error || `Failed to upload ${file.name}`);
        }
      }
      if (uploadedUrls.length > 0) {
        onChange([...images, ...uploadedUrls]);
      }
    } catch {
      setUploadError("Network error while uploading images.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleAddUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (!images.includes(trimmed)) {
      onChange([...images, trimmed]);
    }
    setUrlInput("");
  };

  const handleRemove = (idx: number) => {
    onChange(images.filter((_, i) => i !== idx));
  };

  const handleMakeCover = (idx: number) => {
    if (idx === 0) return;
    const target = images[idx];
    const rest = images.filter((_, i) => i !== idx);
    onChange([target, ...rest]);
  };

  return (
    <div className="space-y-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block font-semibold text-[#1E293B]">
          {label} ({images.length})
        </label>
        <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F3F6FD] hover:bg-gray-200 text-[#232c57] font-semibold border border-gray-200 transition">
          {uploading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Uploading...
            </>
          ) : (
            <>
              <Upload className="w-3.5 h-3.5 text-[#F79837]" />
              Upload Multiple Images
            </>
          )}
          <input
            type="file"
            multiple
            accept="image/*"
            onChange={handleFilesChange}
            disabled={uploading}
            className="hidden"
          />
        </label>
      </div>

      {/* Optional paste URL */}
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAddUrl();
            }
          }}
          placeholder="Or paste an image URL and click Add"
          className="w-full p-2 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
        />
        <button
          type="button"
          onClick={handleAddUrl}
          className="px-3 py-2 bg-[#F3F6FD] hover:bg-gray-200 text-[#232c57] font-semibold rounded-lg border border-gray-200 inline-flex items-center gap-1 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" /> Add
        </button>
      </div>

      {uploadError && (
        <p className="text-[11px] text-red-600">{uploadError}</p>
      )}

      {images.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5 pt-1">
          {images.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              className="relative group rounded-lg overflow-hidden border border-gray-200 aspect-[4/3] bg-gray-100"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`Photo ${idx + 1}`}
                className="w-full h-full object-cover"
              />
              {idx === 0 ? (
                <span className="absolute top-1 left-1 bg-[#232c57] text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                  Cover
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => handleMakeCover(idx)}
                  className="absolute top-1 left-1 bg-black/60 hover:bg-[#232c57] text-white text-[9px] px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition inline-flex items-center gap-0.5"
                  title="Set as Cover"
                >
                  <Star className="w-2.5 h-2.5" /> Cover
                </button>
              )}
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                className="absolute top-1 right-1 bg-red-600/85 hover:bg-red-700 text-white p-0.5 rounded-full opacity-0 group-hover:opacity-100 transition"
                title="Remove image"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
