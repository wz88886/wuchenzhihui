declare global {
  namespace JSX {
    interface IntrinsicElements {
      'model-viewer': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
        src?: string;
        alt?: string;
        autoRotate?: boolean;
        cameraControls?: boolean;
        touchAction?: string;
        cameraOrbit?: string;
        exposure?: string;
        shadowIntensity?: string;
        minCameraOrbitDistance?: string;
        maxCameraOrbitDistance?: string;
        loading?: 'eager' | 'lazy';
        reveal?: 'auto' | 'manual';
        onLoad?: (e: any) => void;
        onError?: (e: any) => void;
        onProgress?: (e: any) => void;
        style?: React.CSSProperties;
        key?: string | number;
      };
    }
  }
}

export {};
