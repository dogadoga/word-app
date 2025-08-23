import React from 'react'

interface IconProps {
  size?: number
  color?: string
}

export const AppIcon: React.FC<IconProps> = ({ size = 512, color = '#3b82f6' }) => {
  return (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 512 512" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Background circle */}
      <circle cx="256" cy="256" r="256" fill={color} />
      
      {/* Book icon */}
      <path 
        d="M128 96C128 78.3 142.3 64 160 64H288C305.7 64 320 78.3 320 96V128H352C369.7 128 384 142.3 384 160V416C384 433.7 369.7 448 352 448H160C142.3 448 128 433.7 128 416V96Z" 
        fill="white" 
      />
      
      {/* Pages */}
      <path 
        d="M192 160H320V192H192V160Z"
        fill={color}
      />
      <path 
        d="M192 224H320V256H192V224Z"
        fill={color}
      />
      <path 
        d="M192 288H288V320H192V288Z"
        fill={color}
      />
      
      {/* Bookmark */}
      <path 
        d="M336 128V352L368 320L400 352V128C400 110.3 385.7 96 368 96C350.3 96 336 110.3 336 128Z"
        fill="#fbbf24"
      />
    </svg>
  )
}