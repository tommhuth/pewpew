import { memo, useEffect, useEffectEvent, useMemo, useRef } from "react"
import CrystalModel, { CrystalModelRef } from "./crystal-model"
import Hitbox from "@components/hitbox"
import { createParticles } from "@components/effects/particle/particle-mesh"
import { removeEntities, useStore } from "@lib/store"
import { useSink } from "@src/hooks/use-sink"
import { getCollisionBox } from "@lib/world/bounding-boxes"
import { useCollisionDetection } from "@src/hooks/use-collision-detection"
import { useGridClient } from "@src/hooks/use-grid-client"
import { Owner } from "@src/types/bullet"
import { CrystalEntity, EntityType } from "@src/types/entity"
import { addCrystalLight, clearCrystalLight } from "@components/world/terrain/crystal-lights"
import { useFrame } from "@react-three/fiber"
import { createSparks } from "@components/effects/sparks/spark-mesh"
import { useTransitionedState } from "@src/hooks/use-transitioned-state"
import random from "@huth/random"
import { ndelta } from "@lib/helpers/utils"

const crystalParticleColors = ["#bee336", "#31e0b1"]

function Crystal({
    id,
    health,
    variant,
    rotation,
    position: [x, y, z],
}: CrystalEntity) {
    const nextSparkAt = useRef(0)
    const grid = useStore(i => i.world.grid)
    const ref = useRef<CrystalModelRef>(null)
    const [dead, setDead] = useTransitionedState(false)
    const box = useMemo(() => getCollisionBox(variant, rotation), [variant, rotation])
    const [sinkRef, sink] = useSink(box.size[1] + .5)
    const client = useGridClient(
        [x + box.offset[0], y + box.offset[1], z + box.offset[2]],
        box.size,
        { id, type: EntityType.CRYSTAL }
    )

    useCollisionDetection({
        client,
        active: () => health.value > 0,
        bullet: ({ bullet, point, normal }) => {
            createSparks({
                position: [x, y + 1, z],
                speed: [6, 12],
                count: [20, 30],
                offset: [-1, 2]
            })
            createParticles({
                position: point,
                normal,
                speed: [2, 8],
                count: [2, 4],
                radius: [.05, .15],
                stagger: [0, 0],
                color: crystalParticleColors,
            })

            if (bullet.owner === Owner.PLAYER) {
                health.decrease(35)
            }
        },
    })

    const handleDead = useEffectEvent(() => {
        setDead(true)
        createParticles({
            position: client.position,
            offset: [[-.5, .5], [-.5, 0], [-.5, .5]],
            speed: [1, 12],
            normal: [0, 1, 0],
            spread: [[-.25, .25], [0, .25]],
            count: [25, 30],
            radius: [.015, .25],
            color: crystalParticleColors,
        })

        createSparks({
            position: [x, y + 1, z],
            speed: [2, 5],
            count: [40, 50],
            offset: [-1, 1]
        })
        grid.remove(client)
        clearCrystalLight(id)
        sink(() => removeEntities([id]))
    })

    useEffect(() => {
        return addCrystalLight(id, [x, y, z], Math.max(box.size[0], box.size[2]) + 1.5)
    }, [id, x, y, z, box])

    useEffect(() => {
        return health.onChange(value => {
            ref.current?.flash()

            if (value === 0) {
                handleDead()
            }
        })
    }, [health])

    useFrame((state, delta) => {
        if (dead) {
            return
        }

        nextSparkAt.current -= ndelta(delta) * 1_000

        if (nextSparkAt.current <= 0) {
            let radius = Math.max(box.size[0], box.size[2]) / 2

            createSparks({
                position: [x, y, z],
                radius: [radius * .5, radius]
            })
            nextSparkAt.current = random.pick(25, 45, 55, 70, 90)
        }
    })

    return (
        <>
            <group
                ref={sinkRef}
                position={[x, y, z]}
            >
                <CrystalModel
                    ref={ref}
                    variant={variant}
                    rotation-y={rotation}
                />
            </group>
            <Hitbox
                position={client.position}
                size={client.size}
            />
        </>
    )
}

export default memo(Crystal)
