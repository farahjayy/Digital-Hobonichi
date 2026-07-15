import type { ReactNode } from "react";
import "./ui.css";

interface CardProps {
  title?: string;
  children: ReactNode;
  className?: string;
}

export function Card({ title, children, className }: CardProps) {
  return (
    <section className={className ? `card ${className}` : "card"}>
      {title ? <h2 className="card-title">{title}</h2> : null}
      {children}
    </section>
  );
}
