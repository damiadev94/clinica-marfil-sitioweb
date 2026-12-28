import { Fragment } from "react";

/** Un título partido en palabras, para que cada una se pueda mover por su cuenta. */
export function Palabras({ children }: { children: string }) {
  return children.split(" ").map((palabra, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      <span className="palabra">{palabra}</span>
    </Fragment>
  ));
}
