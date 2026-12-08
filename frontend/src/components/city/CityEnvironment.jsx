import { townTiles } from './townLayout'
import './CityEnvironment.css'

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

export default function CityEnvironment({children}) {
    const columns = 25
    const rows = 19

    const roadRows = [0, 9, 18]
    const roadColumns = [0, 8, 16, 24]

    const sidewalkRows = [1, 8, 10, 17]
    const sidewalkColumns = [1, 7, 9, 15, 17, 23]

    const layout = Array.from({ length: rows }, (_, row) =>
        Array.from({ length: columns }, (_, col) => {

            const horizontalRoad = roadRows.includes(row)
            const verticalRoad = roadColumns.includes(col)

            const localCol = col % 8
            const localRow = row % 9

            // Road intersections
            if (horizontalRoad && verticalRoad) {
                return townTiles.asphalt
            }

            // Horizontal roads and crossings
            if (horizontalRoad) {
                if (row === 9 && [4, 12, 20].includes(col)) {
                    return townTiles.crossingVertical[1]
                }

                return townTiles.horizontalRoad
            }

            // Vertical roads and crossings
            if (verticalRoad) {
                if ([8, 16].includes(col) && [4, 13].includes(row)) {
                    return townTiles.crossingHorizontal[1]
                }

                return townTiles.verticalRoad
            }

            // Sidewalks
            if (
                sidewalkRows.includes(row) ||
                sidewalkColumns.includes(col)
            ) {
                return townTiles.pavement
            }

            // Building entrance paths
            if (
                [4, 12, 20].includes(col) &&
                [6, 7, 15, 16].includes(row)
            ) {
                return townTiles.pavement
            }

            // Tree top
            if (localCol === 2 && localRow === 6) {
                return [townTiles.grass, townTiles.treeTop]
            }

            // Tree bottom
            if (localCol === 2 && localRow === 7) {
                return [townTiles.grass, townTiles.treeBottom]
            }

            // Bushes
            if (localCol === 6 && localRow === 7) {
                return [townTiles.grass, townTiles.bush]
            }

            // Streetlights
            if (localCol === 5 && localRow === 7) {
                return [townTiles.grass, townTiles.streetLight]
            }

            // Grass
            return townTiles.grass
        })
    )

    return (
        <div className="town-container">
            <div
                className="town-environment"
                aria-hidden="true"
                style={{
                    gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`
                }}
            >
                {layout.flat().map((tileId, index) => (
                    <div className="town-tile" key={index}>
                        {(Array.isArray(tileId) ? tileId : [tileId]).map(
                            (layerId, layerIndex) => (
                                <img
                                    key={layerIndex}
                                    src={getTile(layerId)}
                                    alt=""
                                    draggable={false}
                                    style={{ zIndex: layerIndex }}
                                />
                            )
                        )}
                    </div>
                ))}
            </div>

            <div className="town-buildings">
                {children}
            </div>
        </div>
    )
}