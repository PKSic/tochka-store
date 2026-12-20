export function SbpQrCode() {
  return (
    <div className="relative mx-auto w-fit rounded-2xl border border-[var(--border-strong)] bg-[#0E1015] p-3 shadow-2xl">
      <span
        aria-hidden="true"
        className="absolute -left-px -top-px h-3.5 w-3.5 rounded-tl-sm border-l-2 border-t-2 border-white/80"
      />
      <span
        aria-hidden="true"
        className="absolute -right-px -top-px h-3.5 w-3.5 rounded-tr-sm border-r-2 border-t-2 border-white/80"
      />
      <span
        aria-hidden="true"
        className="absolute -bottom-px -left-px h-3.5 w-3.5 rounded-bl-sm border-b-2 border-l-2 border-white/80"
      />
      <span
        aria-hidden="true"
        className="absolute -bottom-px -right-px h-3.5 w-3.5 rounded-br-sm border-b-2 border-r-2 border-white/80"
      />

      <div className="rounded-xl bg-white p-3">
        <img
          src="/images/qr-sbp-tochka.png"
          alt="QR-код СБП Точка"
          className="h-44 w-44 object-contain sm:h-52 sm:w-52"
        />
      </div>
    </div>
  );
}
