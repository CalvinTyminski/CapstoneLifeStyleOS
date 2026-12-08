import { buildingLayouts } from './buildingLayouts'
import './CityBuilding.css'

const tiles = import.meta.glob(
  '../../assets/city/tiles/*.png',
  {
    eager: true,
    import: 'default'
  }
)

function getTile(tileId) {
  const filename = `tile_${String(tileId).padStart(4, '0')}.png`

  return tiles[`../../assets/city/tiles/${filename}`]
}

export default function CityBuilding({
  type,
  level = 1,
  tileSize = 32
}) {
  const layout = buildingLayouts[type]?.[level]

  if (!layout) {
    return null
  }

  return (
    <div
      className={`kenney-building kenney-level-${level}`}
      role="img"
      aria-label={`${type} level ${level}`}
      style={{
        width: `${layout[0].length * tileSize}px`,
        '--building-columns': layout[0].length,
        '--building-rows': layout.length,
        gridTemplateColumns: `repeat(${layout[0].length}, minmax(0, 1fr))`
      }}
    >
      {layout.flat(1).map((tileId, index) => (
        <div
          key={index}
          className="kenney-building-tile"
        >
        {tileId !== null &&
            (Array.isArray(tileId) ? tileId : [tileId]).map(
                (layerId, layerIndex) => (
                    <img
                        key={layerIndex}
                        src={getTile(layerId)}
                        alt=""
                        draggable={false}
                        style={{ zIndex: layerIndex }}
                    />
                )
            )
        }
        </div> 
      ))}
    </div>
  )
}