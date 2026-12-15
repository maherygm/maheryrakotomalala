import type { ElementType, ReactNode, CSSProperties } from "react";
import { useReveal } from "../hooks";

interface Props { as?: ElementType; className?: string; style?: CSSProperties; children: ReactNode }

export default function Reveal({ as: Tag = "div", className = "", children, ...rest }: Props) {
  const [ref, cls] = useReveal<HTMLElement>();
  return (
    <Tag ref={ref} className={`rv ${className}${cls}`} {...rest}>
      {children}
    </Tag>
  );
}
