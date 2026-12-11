import './CarouselIndicators.css'

type CarouselIndicatorsProps = {
  activeIndex: number
  count: number
  onSelect: (index: number) => void
  title: string
}

export function CarouselIndicators({
  activeIndex,
  count,
  onSelect,
  title,
}: CarouselIndicatorsProps) {
  return (
    <div
      className="carousel-dots"
      role="group"
      aria-label={`Images for ${title}`}
    >
      {Array.from({ length: count }, (_, index) => (
        <button
          aria-label={`Show image ${index + 1} for ${title}`}
          aria-current={index === activeIndex ? 'true' : undefined}
          key={index}
          onClick={() => onSelect(index)}
          type="button"
        />
      ))}
    </div>
  )
}
