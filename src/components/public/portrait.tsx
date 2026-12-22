'use client';

import Image from 'next/image';
import { useState } from 'react';
import styles from './portrait.module.css';

// Face coordinates and image widths are percentages. The two frames share a focal point.
type Framing = [width: number, height: number, faceX: number, faceY: number, circle: number, profile: number];
const portraits: Partial<Record<string, Framing>> = {
  'staff-01': [495, 880, 52, 46.4, 162, 123],
  'staff-02': [494, 880, 54.2, 42.9, 172, 130],
  'staff-03': [495, 880, 60.6, 40.3, 142, 128],
  'staff-04': [494, 880, 46.3, 36.1, 146, 110],
  'staff-05': [495, 880, 46.7, 39.5, 140, 110],
  'staff-06': [880, 494, 51.4, 34.1, 321, 270],
  'staff-07': [494, 880, 48.5, 36.5, 133, 105],
  'staff-08': [587, 880, 54.6, 31.1, 120, 113],
  'staff-09': [495, 880, 47.6, 33.7, 114, 106],
  'staff-10': [494, 880, 47.3, 33.1, 150, 114],
  'staff-11': [495, 880, 49, 44.2, 136, 105],
  'staff-12': [880, 494, 49.8, 33.6, 299, 270],
  'staff-13': [495, 880, 43, 33.5, 142, 118],
  'staff-14': [880, 494, 50.9, 43.4, 346, 280],
  'staff-15': [495, 880, 48, 37.7, 148, 112],
  'staff-16': [495, 880, 54.6, 35.2, 118, 115],
  'staff-17': [880, 495, 50.8, 31.4, 299, 288],
  'staff-18': [494, 880, 44.8, 45.2, 225, 165],
};

export function Portrait({ name, id, profile = false }: { name: string; id?: string; profile?: boolean }) {
  const [failed, setFailed] = useState(false);
  const framing = id ? portraits[id] : undefined;
  const [width, height, x, y, circleWidth, profileWidth] = framing ?? [];
  const initials = name.split(' ').slice(-2).map((word) => word[0]).join('');
  return (
    <span aria-hidden className={styles.portrait} data-profile={profile || undefined}>
      {framing && !failed ? (
        <Image width={width} height={height} alt="" src={`/images/school-staff/${id}.webp`} unoptimized
          style={{
            width: `${profile ? profileWidth : circleWidth}%`,
            transform: `translate(-${x}%, -${y}%)`,
          }}
          onError={() => setFailed(true)} />
      ) : initials}
    </span>
  );
}
