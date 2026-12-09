import { useTransitionedState } from "@src/hooks/use-transitioned-state"
import { Color, InstancedMesh, SphereGeometry } from "three"
import random from "@huth/random"
import { SPARK_COUNT, WORLD_TOP_EDGE } from "@lib/const"
import { useStore } from "@lib/store"
import { map, ndelta, setColorAt, setMatrixAt, setMatrixNullAt } from "@lib/helpers/utils"
import LoopCounter from "@lib/helpers/loop-counter"
import { useInstanceClear } from "@src/hooks/use-instance-clear"
import { Tuple2, Tuple3 } from "@src/types/global"
import { useFrame } from "@react-three/fiber"

export interface Spark {
    position: Tuple3
    speed: number
    gravity: number
    angle: number
    velocity: Tuple3
    radius: number
    size: number
    id: number
}

export const sparks: Spark[] = []

const sparkId = new LoopCounter(SPARK_COUNT)

export interface CreateSparksParams {
    position: Tuple3
    speed?: Tuple2
    count?: Tuple2 | number
    radius?: Tuple2 | number
    offset?: Tuple2
    gravity?: number
}

export function createSparks({
    position,
    speed = [.1, 2],
    count = [0, 1],
    gravity = .25,
    offset = [0, 0],
    radius = [.25, 1],
}: CreateSparksParams) {
    const amount = Array.isArray(count) ? random.integer(...count) : count
    const [minRadius, maxRadius] = typeof radius === "number" ? [radius, radius] : radius

    for (let i = 0; i < amount; i++) {
        const y = position[1] + random.float(...offset)

        sparks.push({
            id: sparkId.next(),
            speed: random.float(...speed),
            angle: random.float(0, Math.PI * 2),
            position: [
                position[0],
                y,
                position[2],
            ],
            gravity,
            velocity: [0, 0, 0],
            size: random.float(.01, .06),
            // cubed 0-1 so it clusters near min but stays inside [min, max]
            radius: minRadius + (maxRadius - minRadius) * Math.pow(random.float(0, 1), 3),
        })
    }
}

const geometry = new SphereGeometry(1, 6, 6)
const colors = new Float32Array(SPARK_COUNT * 3).fill(1)
const startColor = new Color("#fff")
const endColor = new Color("#e5ff00")
const _color = new Color()

export default function SparkMesh() {
    const [instance, setSparkInstance] = useTransitionedState<InstancedMesh | null>(null)

    useInstanceClear(instance, SPARK_COUNT)

    useFrame((_, delta) => {
        const { player } = useStore.getState()

        if (!instance || !player.object) {
            return
        }

        const nd = ndelta(delta)
        const diagonal = 20

        for (let i = sparks.length - 1; i >= 0; i--) {
            const spark = sparks[i]
            const { radius } = spark

            spark.angle += spark.speed * nd
            spark.gravity += spark.speed * nd

            spark.position[1] += spark.gravity * nd

            spark.size *= map(spark.position[1], 5, 30 + spark.speed * 5, 1, 0)

            const pos = [
                spark.position[0] + Math.cos(spark.angle) * radius,
                spark.position[1],
                spark.position[2] - Math.sin(spark.angle) * radius,
            ]

            _color.lerpColors(
                startColor,
                endColor,
                map(spark.position[1], 0, 3 + spark.speed * 2, 0, 1),
            )

            setColorAt(instance, spark.id, _color)
            setMatrixAt(instance, spark.id, pos, undefined, spark.size)

            if (
                spark.position[2] < player.object.position.z - diagonal ||
                spark.position[1] > WORLD_TOP_EDGE * 3 ||
                spark.size < .01
            ) {
                setMatrixNullAt(instance, spark.id)
                sparks.splice(i, 1)
            }
        }
    })

    return (
        <instancedMesh
            ref={setSparkInstance}
            args={[geometry, undefined, SPARK_COUNT]}
            frustumCulled={false}
        >
            <instancedBufferAttribute attach="instanceColor" args={[colors, 3]} />
            <meshBasicMaterial color="#fff" toneMapped={false} />
        </instancedMesh>
    )
}
