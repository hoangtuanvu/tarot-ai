declare module 'react-test-renderer' {
  import { ReactElement } from 'react';

  // Loose stubs matching @types/react-test-renderer in spirit (any-typed)
  // so tests can freely access `.props.foo`, call instance methods, etc.

  export interface ReactTestRendererJSON {
    type: string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    props: any;
    children: null | Array<ReactTestRendererJSON | string>;
  }

  export interface ReactTestInstance {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    type: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    props: any;
    parent: ReactTestInstance | null;
    children: Array<ReactTestInstance | string>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    instance: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    findAllByProps(props: any): ReactTestInstance[];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    findAllByType(type: any): ReactTestInstance[];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    findByProps(props: any): ReactTestInstance;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    findByType(type: any): ReactTestInstance;
  }

  export interface ReactTestRenderer {
    root: ReactTestInstance;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    toJSON(): any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    toTree(): any;
    unmount(): void;
    update(element: ReactElement): void;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  export function create(element: ReactElement, options?: any): ReactTestRenderer;
  export function act<T>(callback: () => T | Promise<T>): Promise<T> | void;

  // Namespace alias so `TestRenderer.ReactTestRenderer` (qualified type access)
  // works for tests that import the default export as a namespace identifier.
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace TestRenderer {
    export type ReactTestRenderer = import('react-test-renderer').ReactTestRenderer;
    export type ReactTestInstance = import('react-test-renderer').ReactTestInstance;
    export type ReactTestRendererJSON = import('react-test-renderer').ReactTestRendererJSON;
  }
  export { TestRenderer };

  const _default: { create: typeof create; act: typeof act };
  export default _default;
}

// Global namespace alias so `TestRenderer.ReactTestRenderer` works when tests
// reference it via the imported default identifier as a type qualifier.
// eslint-disable-next-line @typescript-eslint/no-namespace
declare namespace TestRenderer {
  type ReactTestRenderer = import('react-test-renderer').ReactTestRenderer;
  type ReactTestInstance = import('react-test-renderer').ReactTestInstance;
  type ReactTestRendererJSON = import('react-test-renderer').ReactTestRendererJSON;
}
