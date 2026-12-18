import { useState, useRef, useLayoutEffect } from 'react';
import { Maximize2 } from 'lucide-react';
import { type Dish, photo, plated } from '@/lib/recipes/catalog';
import cues from '@/lib/recipes/step-cues.json';

export function stepCue(dish: Dish, index: number) {
  return cues[dish.id as keyof typeof cues]?.[index] ?? dish.steps[index];
}

type PictureProps = { dish: Dish; index: number; thumbnail?: boolean };
export function StepPicture({ dish, index, thumbnail }: PictureProps) {
  const finished = index === dish.steps.length - 1;
  return (
    <img
      draggable={false}
      className={finished && plated(dish) ? 'stepArt plated' : 'stepArt'}
      loading={thumbnail ? 'lazy' : 'eager'}
      alt={thumbnail ? '' : stepCue(dish, index)}
      src={finished ? photo(dish) : '/assets/steps/' + dish.id + '-' + (index + 1) + '.webp'}
    />
  );
}
function Detail({ dish, index }: PictureProps) {
  const [zoom, setZoom] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const area = ref.current!;
    area.scrollLeft = (area.scrollWidth - area.clientWidth) / 2;
    area.scrollTop = (area.scrollHeight - area.clientHeight) / 2;
  }, [zoom, index]);
  return (
    <div ref={ref} className="pictureDetail">
      <button aria-label="Zoom image" aria-pressed={zoom} onClick={() => setZoom(!zoom)}>
        <StepPicture dish={dish} index={index} />
      </button>
    </div>
  );
}
export function StepFigure({ dish, index, expand }: PictureProps & { expand?: () => void }) {
  return (
    <figure className="stepFigure">
      {expand ? (
        <button className="stepZoom" aria-label="Enlarge step image" onClick={expand}>
          <StepPicture dish={dish} index={index} />
          <span>
            <Maximize2 />
          </span>
        </button>
      ) : (
        <Detail dish={dish} index={index} />
      )}
      <figcaption>
        <b>{index === dish.steps.length - 1 ? 'To serve' : 'Look for'}</b>
        {stepCue(dish, index)}
      </figcaption>
    </figure>
  );
}
