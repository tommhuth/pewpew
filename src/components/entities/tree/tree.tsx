import { memo, useEffect, useEffectEvent, useMemo, useRef } from "react"
import TreeModel, { TreeModelRef } from "./tree-model"
import Hitbox from "@components/hitbox"
import { createParticles, CreateParticlesParams } from "@components/effects/particle/particle-mesh"
import { createLeaves } from "@components/effects/leaf/leaf-mesh"
import { removeEntities } from "@lib/store"
import { useCollisionDetection } from "@src/hooks/use-collision-detection"
import { useGridClient } from "@src/hooks/use-grid-client"
import { Owner } from "@src/types/bullet"
import { EntityType, TreeEntity } from "@src/types/entity"
import { Tuple3 } from "@src/types/global"

const trunkSize: Tuple3 = [.28, 1.03, .28]
const crownSize: Tuple3 = [1.25, 1.5, 1.25]

export const crownColor = "#ef7dd8"

function Tree({
    id,
    variant,
    health,
    rotation,
    position: [x, y, z],
}: TreeEntity) {
    const treeModelRef = useRef<TreeModelRef>(null)
    const damagedBy = useMemo(() => new Set<string>(), [])
    const data = useMemo(() => ({ id, type: EntityType.TREE }), [id])
    const trunk = useGridClient(
        [x, y + trunkSize[1] / 2, z],
        trunkSize,
        data
    )
    const crown = useGridClient(
        [x, y + trunkSize[1] + crownSize[1] / 2, z],
        crownSize,
        data
    )

    // player collision only, bullets pass through
    useCollisionDetection({
        client: trunk,
        autoRemove: false,
    })

    useCollisionDetection({
        client: crown,
        autoRemove: false,
        player(data, { position }) {
            createLeaves({
                position,
                size: [.2, .2, 0],
                velocity: [0, 1, 4],
                count: [0, 1],
            })
        },
        bullet: ({ bullet, point, normal }) => {
            if (damagedBy.has(bullet.id)) {
                return
            }

            damagedBy.add(bullet.id)
            treeModelRef.current?.bend(normal)
            createParticles({
                position: point,
                offset: [[-.1, .1], [-.1, .1], [0, 0]],
                normal,
                speed: [2, 8],
                spread: [[-.5, .5], [-.5, .5]],
                count: [1, 2],
                radius: [.05, .15],
                stagger: [0, 0],
                color: crownColor,
            })
            createLeaves({
                position: point,
                size: [.2, .2, 0],
                velocity: [-normal[0] * 6, .1, -normal[2] * 6],
                count: [4, 7],
            })

            if (bullet.owner === Owner.PLAYER) {
                health.decrease(15)
            }
        },
    })

    const handleDead = useEffectEvent(() => {
        let sharedProps = {
            normal: [0, 0, 1],
            position: crown.position,
            color: crownColor,
        } satisfies Partial<CreateParticlesParams>

        createParticles({
            offset: [[-.5, .5], [0, 1.5], [-.5, .5]],
            speed: [5, 12],
            spread: [[-1, 1], [-1, 1]],
            count: [8, 15],
            radius: [.085, .2],
            ...sharedProps
        })
        createParticles({
            offset: [[-.5, .5], [0, 1.5], [-.5, .5]],
            speed: [1, 2],
            spread: [[-1, 1], [-1, 1]],
            count: [5, 9],
            radius: [.15, .3],
            ...sharedProps
        })
        createLeaves({
            position: crown.position,
            size: crown.size,
            velocity: [0, .5, 0],
            count: [15, 20],
        })
        removeEntities([id])
    })

    useEffect(() => health.onChange(value => {
        treeModelRef.current?.flash()

        if (value === 0) {
            handleDead()
        }
    }), [health])

    return (
        <>
            <TreeModel
                ref={treeModelRef}
                variant={variant}
                position={[x, y, z]}
                rotation-y={rotation}
            />
            <Hitbox
                position={trunk.position}
                size={trunk.size}
            />
            <Hitbox
                position={crown.position}
                size={crown.size}
            />
        </>
    )
}

export default memo(Tree)
