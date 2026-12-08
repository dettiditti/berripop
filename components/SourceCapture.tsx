"use client";

import { useEffect } from "react";
import { captureSource } from "@/lib/attribution";

/**
 * Keeps the link tag a visitor arrived with (?src=tiktok on the bio link) in
 * this browser until they sign up (lib/attribution.ts). Nothing is sent here.
 */
export default function SourceCapture() {
  useEffect(() => { captureSource(window.location.search); }, []);
  return null;
}
