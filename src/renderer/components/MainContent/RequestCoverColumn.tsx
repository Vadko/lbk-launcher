interface RequestCover {
  id: string;
  url: string | null;
}

interface RequestCoverColumnProps {
  covers: RequestCover[];
  slots: number;
  className: string;
}

export function RequestCoverColumn({
  covers,
  slots,
  className,
}: RequestCoverColumnProps) {
  const tiles = Array.from({ length: slots }, (_, index) => covers.at(index));

  return (
    <div className={`flex w-[109px] shrink-0 flex-col ${className}`}>
      {tiles.map((cover, index) => (
        <div
          key={cover?.id ?? `slot-${index}`}
          className="h-[165px] w-[109px] shrink-0 overflow-hidden rounded-2xl bg-glass"
        >
          {cover?.url && (
            <img
              src={cover.url}
              alt=""
              draggable={false}
              decoding="async"
              className="h-full w-full object-cover"
            />
          )}
        </div>
      ))}
    </div>
  );
}
