import React from 'react';
import {BRAND} from '../lib/brand';

export type SuriCheerTone = 'cheer' | 'hint' | 'celebrate';

interface SuriCheerStickerProps {
  message: string;
  tone?: SuriCheerTone;
  compact?: boolean;
}

const TONE_STYLES: Record<
  SuriCheerTone,
  {bubble: string; avatarRing: string; text: string; icon: string}
> = {
  cheer: {
    bubble: 'border-[#f0c64d] bg-[#fffaf0]',
    avatarRing: 'border-[#e6b422] bg-[#fff3cc]',
    text: 'text-[#5a3b00]',
    icon: '✨',
  },
  hint: {
    bubble: 'border-[#a7cce8] bg-[#f1f8ff]',
    avatarRing: 'border-[#4a8dc4] bg-[#e3f1fc]',
    text: 'text-[#164473]',
    icon: '💡',
  },
  celebrate: {
    bubble: 'border-[#7ac796] bg-[#e9f9ef]',
    avatarRing: 'border-[#1b7a45] bg-[#d5f2df]',
    text: 'text-[#11522e]',
    icon: '🎉',
  },
};

export const SuriCheerSticker: React.FC<SuriCheerStickerProps> = ({
  message,
  tone = 'cheer',
  compact = false,
}) => {
  const st = TONE_STYLES[tone];
  return (
    <div className="flex items-center gap-2">
      <div
        className={`shrink-0 overflow-hidden rounded-full border-2 shadow-xs ${st.avatarRing} ${
          compact ? 'h-8 w-8' : 'h-11 w-11'
        }`}
      >
        <img
          src={BRAND.suriSubbuImg}
          alt="సూరి మరియు సుబ్బు"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      </div>
      <div
        className={`min-w-0 flex-1 rounded-2xl rounded-bl-md border shadow-xs ${st.bubble} ${
          compact ? 'px-2.5 py-1.5' : 'border-2 px-3 py-2'
        }`}
      >
        <p
          className={`font-bold leading-snug ${st.text} ${
            compact ? 'text-[11px] sm:text-xs' : 'text-xs sm:text-sm font-extrabold'
          }`}
        >
          <span aria-hidden="true" className="mr-1">
            {st.icon}
          </span>
          {message}
        </p>
      </div>
    </div>
  );
};
