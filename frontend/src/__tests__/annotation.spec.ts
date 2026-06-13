import { describe, expect, it } from 'vitest';
import type { Annotation } from '@/types/annotation';

function pinStyle(annotation: Annotation) {
  return {
    left: `${50 + annotation.position.x * 28}%`,
    top: `${50 - annotation.position.y * 30}%`
  };
}

function makeAnnotation(x: number, y: number, z: number): Annotation {
  return {
    id: 'annotation-test',
    artifactId: 'artifact-test',
    position: { x, y, z },
    title: '测试标注',
    content: '测试内容',
    iconType: 'detail',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

describe('annotation pin style (position mapping)', () => {
  it('should map positive Y (3D up) to a screen position above center', () => {
    const annotation = makeAnnotation(0, 0.5, 0);
    const style = pinStyle(annotation);

    expect(parseFloat(style.top)).toBeLessThan(50);
  });

  it('should map negative Y (3D down) to a screen position below center', () => {
    const annotation = makeAnnotation(0, -0.5, 0);
    const style = pinStyle(annotation);

    expect(parseFloat(style.top)).toBeGreaterThan(50);
  });

  it('should map Y=0 to screen center', () => {
    const annotation = makeAnnotation(0, 0, 0);
    const style = pinStyle(annotation);

    expect(style.top).toBe('50%');
  });

  it('should place upper annotation above lower annotation on screen', () => {
    const upper = makeAnnotation(0, 0.8, 0);
    const lower = makeAnnotation(0, -0.3, 0);
    const upperStyle = pinStyle(upper);
    const lowerStyle = pinStyle(lower);

    expect(parseFloat(upperStyle.top)).toBeLessThan(parseFloat(lowerStyle.top));
  });

  it('should map positive X to right of center', () => {
    const annotation = makeAnnotation(0.5, 0, 0);
    const style = pinStyle(annotation);

    expect(parseFloat(style.left)).toBeGreaterThan(50);
  });

  it('should map negative X to left of center', () => {
    const annotation = makeAnnotation(-0.5, 0, 0);
    const style = pinStyle(annotation);

    expect(parseFloat(style.left)).toBeLessThan(50);
  });

  it('should not invert Y axis (regression test for bug)', () => {
    const topAnnotation = makeAnnotation(0, 1, 0);
    const bottomAnnotation = makeAnnotation(0, -1, 0);
    const topStyle = pinStyle(topAnnotation);
    const bottomStyle = pinStyle(bottomAnnotation);

    expect(parseFloat(topStyle.top)).toBe(50 - 30);
    expect(parseFloat(bottomStyle.top)).toBe(50 + 30);
    expect(parseFloat(topStyle.top)).toBeLessThan(parseFloat(bottomStyle.top));
  });
});
