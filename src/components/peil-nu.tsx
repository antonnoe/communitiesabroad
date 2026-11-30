"use client";

import { useState } from "react";

// De huidige waarde, ingekort met "toon volledig". Open: alleen de volledige tekst en eronder "toon minder".
export default function PeilNu({ label, tekst, kort, meer, minder }: { label: string; tekst: string; kort: string; meer: string; minder: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mut-nu">
      <p className="mut-waarde">
        {label} <b>{open ? tekst : `${kort}…`}</b>
      </p>
      <button type="button" className="mut-meer" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? minder : meer}
      </button>
    </div>
  );
}
