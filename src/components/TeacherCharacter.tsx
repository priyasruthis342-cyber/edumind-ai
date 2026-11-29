import React from 'react';

interface TeacherCharacterProps {
  isSpeaking: boolean;
  isWriting: boolean;
  isWaiting: boolean;
  className?: string;
}

export function TeacherCharacter({
  isSpeaking,
  isWriting,
  isWaiting,
  className = ''
}: TeacherCharacterProps) {
  return (
    <div className={`relative flex flex-col items-center select-none ${className}`}>
      {/* Teacher Status Bubble */}
      <div className="mb-2 px-3 py-1 rounded-full bg-white/95 border border-emerald-300 shadow-sm text-xs font-bold text-emerald-900 flex items-center gap-1.5 animate-in fade-in duration-200">
        {isWriting ? (
          <>
            <span className="h-2 w-2 rounded-full bg-amber-500 animate-ping" />
            <span>✍️ கரும்பலகையில் எழுதுகிறார்...</span>
          </>
        ) : isSpeaking ? (
          <>
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
            <span>👩‍🏫 பாடம் நடத்துகிறார்...</span>
          </>
        ) : isWaiting ? (
          <>
            <span className="h-2 w-2 rounded-full bg-indigo-500 animate-pulse" />
            <span>👂 உங்கள் பதிலுக்காக காத்திருக்கிறார்</span>
          </>
        ) : (
          <span>👩‍🏫 உங்கள் கணித ஆசிரியை</span>
        )}
      </div>

      {/* SVG Female Teacher Character */}
      <div className="relative w-36 h-52 sm:w-44 sm:h-64 filter drop-shadow-lg">
        <svg
          viewBox="0 0 200 280"
          className="w-full h-full"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="sareeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0d9488" />
              <stop offset="100%" stopColor="#042f2e" />
            </linearGradient>
            <linearGradient id="blouseGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
            <linearGradient id="skinGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fcd34d" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
            <linearGradient id="hairGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>

            <style>
              {`
                @keyframes mouthMoving {
                  0%, 100% { transform: scaleY(0.3); }
                  50% { transform: scaleY(1.4); }
                }
                @keyframes headNod {
                  0%, 100% { transform: rotate(0deg); }
                  50% { transform: rotate(2deg); }
                }
                @keyframes writingArm {
                  0% { transform: rotate(-5deg) translate(0, 0); }
                  25% { transform: rotate(3deg) translate(6px, -4px); }
                  50% { transform: rotate(-2deg) translate(2px, 6px); }
                  75% { transform: rotate(4deg) translate(8px, 1px); }
                  100% { transform: rotate(-5deg) translate(0, 0); }
                }
                @keyframes chalkGlow {
                  0%, 100% { opacity: 0.8; filter: drop-shadow(0 0 3px #fef08a); }
                  50% { opacity: 1; filter: drop-shadow(0 0 8px #fef08a); }
                }
                @keyframes eyeBlink {
                  0%, 96%, 100% { transform: scaleY(1); }
                  98% { transform: scaleY(0.1); }
                }
                @keyframes gentleBreath {
                  0%, 100% { transform: translateY(0); }
                  50% { transform: translateY(-2px); }
                }
                .teacher-head {
                  transform-origin: 100px 90px;
                  ${isSpeaking ? 'animation: headNod 1.6s ease-in-out infinite;' : ''}
                }
                .teacher-mouth {
                  transform-origin: 100px 84px;
                  ${isSpeaking ? 'animation: mouthMoving 0.28s ease-in-out infinite;' : ''}
                }
                .teacher-eyes {
                  transform-origin: 100px 65px;
                  animation: eyeBlink 4s ease-in-out infinite;
                }
                .teacher-writing-arm {
                  transform-origin: 135px 125px;
                  ${isWriting ? 'animation: writingArm 0.9s ease-in-out infinite;' : ''}
                }
                .chalk-tip {
                  ${isWriting ? 'animation: chalkGlow 0.5s ease-in-out infinite;' : ''}
                }
                .teacher-body {
                  animation: gentleBreath 3s ease-in-out infinite;
                }
              `}
            </style>
          </defs>

          {/* TEACHER BODY GROUP */}
          <g className="teacher-body">
            {/* Saree & Torso */}
            <path
              d="M60 270 L70 145 C75 125 125 125 130 145 L140 270 Z"
              fill="url(#sareeGrad)"
            />

            {/* Saree Pallu Drape across shoulder */}
            <path
              d="M72 145 Q90 180 135 240 L145 270 L115 270 Q80 195 68 155 Z"
              fill="#0f766e"
              opacity="0.95"
            />
            {/* Golden Saree Zari Border */}
            <path
              d="M72 145 Q90 180 135 240"
              stroke="#fbbf24"
              strokeWidth="4"
              fill="none"
            />

            {/* Blouse & Neck Collar */}
            <path
              d="M78 135 L122 135 L118 165 C105 175 95 175 82 165 Z"
              fill="url(#blouseGrad)"
            />

            {/* Neck */}
            <rect x="91" y="98" width="18" height="24" rx="6" fill="#f59e0b" />

            {/* TEACHER HEAD & FACE */}
            <g className="teacher-head">
              {/* Back Hair Bun */}
              <circle cx="100" cy="52" r="38" fill="url(#hairGrad)" />

              {/* Jasmine Flowers (Mullai / Mallipoo) in Hair Bun */}
              <circle cx="75" cy="52" r="5" fill="#fef08a" stroke="#ffffff" strokeWidth="1.5" />
              <circle cx="78" cy="42" r="5" fill="#fef08a" stroke="#ffffff" strokeWidth="1.5" />
              <circle cx="85" cy="34" r="5" fill="#fef08a" stroke="#ffffff" strokeWidth="1.5" />
              <circle cx="95" cy="28" r="5" fill="#fef08a" stroke="#ffffff" strokeWidth="1.5" />
              <circle cx="105" cy="28" r="5" fill="#fef08a" stroke="#ffffff" strokeWidth="1.5" />
              <circle cx="115" cy="34" r="5" fill="#fef08a" stroke="#ffffff" strokeWidth="1.5" />
              <circle cx="122" cy="42" r="5" fill="#fef08a" stroke="#ffffff" strokeWidth="1.5" />

              {/* Face Shape */}
              <ellipse cx="100" cy="72" rx="26" ry="30" fill="url(#skinGrad)" />

              {/* Front Hair Bangs */}
              <path
                d="M74 65 C75 42 125 42 126 65 C118 50 105 48 100 52 C95 48 82 50 74 65 Z"
                fill="url(#hairGrad)"
              />

              {/* Bindi (Pottu) */}
              <circle cx="100" cy="58" r="2.5" fill="#b91c1c" />

              {/* Eyes & Eyebrows */}
              <g className="teacher-eyes">
                {/* Eyebrows */}
                <path d="M85 58 Q91 55 96 58" stroke="#0f172a" strokeWidth="1.8" strokeLinecap="round" fill="none" />
                <path d="M104 58 Q109 55 115 58" stroke="#0f172a" strokeWidth="1.8" strokeLinecap="round" fill="none" />
                
                {/* Eyes */}
                <ellipse cx="90" cy="65" rx="4.5" ry="3.5" fill="#ffffff" />
                <circle cx="91" cy="65" r="2.2" fill="#0f172a" />
                <circle cx="92" cy="64" r="0.8" fill="#ffffff" />

                <ellipse cx="110" cy="65" rx="4.5" ry="3.5" fill="#ffffff" />
                <circle cx="111" cy="65" r="2.2" fill="#0f172a" />
                <circle cx="112" cy="64" r="0.8" fill="#ffffff" />
              </g>

              {/* Teacher Spectacles (Glasses) */}
              <rect x="83" y="60" width="15" height="11" rx="4" fill="none" stroke="#dc2626" strokeWidth="1.5" />
              <rect x="102" y="60" width="15" height="11" rx="4" fill="none" stroke="#dc2626" strokeWidth="1.5" />
              <line x1="98" y1="65" x2="102" y2="65" stroke="#dc2626" strokeWidth="1.5" />

              {/* Nose */}
              <path d="M100 68 Q102 73 99 74" stroke="#d97706" strokeWidth="1.5" strokeLinecap="round" fill="none" />

              {/* Cheeks blush */}
              <circle cx="82" cy="74" r="4.5" fill="#fb7185" opacity="0.4" />
              <circle cx="118" cy="74" r="4.5" fill="#fb7185" opacity="0.4" />

              {/* Mouth (Animates when speaking) */}
              <g className="teacher-mouth">
                {isSpeaking ? (
                  <ellipse cx="100" cy="84" rx="4.5" ry="3.5" fill="#991b1b" />
                ) : (
                  <path d="M94 82 Q100 87 106 82" stroke="#b91c1c" strokeWidth="2" strokeLinecap="round" fill="none" />
                )}
              </g>

              {/* Earrings (Jhumkas) */}
              <circle cx="73" cy="76" r="3" fill="#fbbf24" stroke="#d97706" strokeWidth="1" />
              <circle cx="127" cy="76" r="3" fill="#fbbf24" stroke="#d97706" strokeWidth="1" />
            </g>

            {/* Left Arm (Holding Notes Register or resting politely) */}
            <path
              d="M72 145 C60 170 65 195 85 205 L92 195 C78 185 75 165 82 145 Z"
              fill="url(#skinGrad)"
            />
            {/* Green Bangle on Left Wrist */}
            <circle cx="85" cy="202" r="4" fill="none" stroke="#15803d" strokeWidth="2.5" />

            {/* Teacher Notes Folder in Left Hand */}
            <rect x="75" y="195" width="22" height="30" rx="3" fill="#3b82f6" stroke="#1d4ed8" strokeWidth="1.5" transform="rotate(-15 86 210)" />
            <line x1="79" y1="205" x2="93" y2="201" stroke="#ffffff" strokeWidth="1.5" />
            <line x1="80" y1="212" x2="94" y2="208" stroke="#ffffff" strokeWidth="1.5" />

            {/* Right Arm: Dynamically animates into Writing Chalk or Teaching gesture */}
            <g className="teacher-writing-arm">
              {isWriting ? (
                // Arm extended toward chalkboard holding chalk
                <g>
                  {/* Upper and Lower Arm extending right towards board */}
                  <path
                    d="M128 140 C145 140 165 130 182 118 L188 126 C168 142 145 150 128 148 Z"
                    fill="url(#skinGrad)"
                  />
                  {/* Red/Gold Bangle on Right Wrist */}
                  <circle cx="178" cy="122" r="4.5" fill="none" stroke="#dc2626" strokeWidth="2.5" />

                  {/* Hand holding chalk piece */}
                  <ellipse cx="186" cy="122" rx="5" ry="4" fill="url(#skinGrad)" />
                  <path d="M188 120 L198 114 L200 117 L190 123 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="0.8" />
                  {/* Glowing Chalk dust spark */}
                  <circle cx="200" cy="115" r="3" fill="#fef08a" className="chalk-tip" />
                </g>
              ) : isSpeaking ? (
                // Arm gesturing politely towards students and board
                <g>
                  <path
                    d="M128 140 C142 155 155 165 168 152 L172 160 C155 178 140 165 126 148 Z"
                    fill="url(#skinGrad)"
                  />
                  <circle cx="165" cy="158" r="4.5" fill="none" stroke="#dc2626" strokeWidth="2.5" />
                  <ellipse cx="172" cy="155" rx="5" ry="4" fill="url(#skinGrad)" />
                </g>
              ) : (
                // Arm resting gently at side
                <g>
                  <path
                    d="M128 140 C138 165 135 190 120 205 L112 198 C122 185 125 165 120 145 Z"
                    fill="url(#skinGrad)"
                  />
                  <circle cx="118" cy="200" r="4" fill="none" stroke="#dc2626" strokeWidth="2.5" />
                </g>
              )}
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
}
