declare module 'vaul' {
  import * as React from 'react';
  export interface DrawerRootProps extends React.ComponentProps<'div'> {
    shouldScaleBackground?: boolean;
    children?: React.ReactNode;
  }
  export const Drawer: {
    Root: React.FC<DrawerRootProps>;
    Trigger: React.FC<any>;
    Portal: React.FC<any>;
    Close: React.FC<any>;
    Overlay: React.ForwardRefExoticComponent<any>;
    Content: React.ForwardRefExoticComponent<any>;
    Title: React.ForwardRefExoticComponent<any>;
    Description: React.ForwardRefExoticComponent<any>;
  };
}
