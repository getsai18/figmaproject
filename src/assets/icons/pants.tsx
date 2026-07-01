import React from 'react';

interface Props extends React.SVGProps<SVGSVGElement> {}

export function ReactComponent({ className, ...props }: Props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <path d="M4 6h16"/>
      <path d="M6 22a2 2 0 0 1-2-2V3c0-.6.4-1 1-1h14c.6 0 1 .4 1 1v17a2 2 0 0 1-2 2h-3l-3-10-3 10Z"/>
      <path d="m6 11-2 1"/>
      <path d="M9 8.5V6"/>
      <path d="M15 6v2.5"/>
      <path d="m20 12-2-1"/>
      <path d="M4 18h6"/>
      <path d="M14 18h6"/>
    </svg>
  );
}

export default ReactComponent;
