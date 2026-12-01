import { Ref, useImperativeHandle, useMemo, useRef } from "react"
import { useGLTF } from "@react-three/drei"
import { ThreeElements, useFrame } from "@react-three/fiber"
import { Group, Mesh, Quaternion, Vector3 } from "three"
import { spacebitsMaterial, spacebitsMaterialPool } from "@components/entities/spacebits-material"
import treesModel from "@assets/models/trees.glb"
import { Tuple3 } from "@src/types/global"
import { useMaterialSwap } from "@src/hooks/use-material-swap"
import { useBend } from "@src/hooks/use-bend"
import QuaternionSpring from "@lib/helpers/quaternion-spring"
import { useStore } from "@lib/store"
import { clamp, ndelta } from "@lib/helpers/utils"
import random from "@huth/random"

export enum TreeType {
    TYPE3_01 = "Tree_Type3_01_Model",
    TYPE3_02 = "Tree_Type3_02_Model",
    TYPE3_03 = "Tree_Type3_03_Model",
    TYPE3_04 = "Tree_Type3_04_Model",
    TYPE3_05 = "Tree_Type3_05_Model",
    TYPE4_01 = "Tree_Type4_01_Model",
    TYPE4_02 = "Tree_Type4_02_Model",
    TYPE4_03 = "Tree_Type4_03_Model",
    TYPE4_04 = "Tree_Type4_04_Model",
    TYPE4_05 = "Tree_Type4_05_Model",
    TYPE5_01 = "Tree_Type5_01_Model",
    TYPE5_02 = "Tree_Type5_02_Model",
    TYPE5_03 = "Tree_Type5_03_Model",
    TYPE5_04 = "Tree_Type5_04_Model",
    TYPE7_01 = "Tree_Type7_01_Model",
    TYPE7_02 = "Tree_Type7_02_Model",
    TYPE7_03 = "Tree_Type7_03_Model",
    TYPE7_04 = "Tree_Type7_04_Model",
}

export const treeVariants = Object.entries(TreeType)

export type TreeModelRef = {
    // tilts away from the normal, any bullet
    bend: (normal: Tuple3, amount?: number) => void
    // hit flash, on damage only
    flash: () => void
}

type TreeModelProps = {
    ref?: Ref<TreeModelRef>
    variant: TreeType
} & Omit<ThreeElements["mesh"], "ref">

const _quat = new Quaternion()
const _axis = new Vector3()
const _pos = new Vector3()

export default function TreeModel({
    ref,
    variant,
    position,
    ...rest
}: TreeModelProps) {
    const { nodes } = useGLTF(treesModel) as unknown as { nodes: Record<TreeType, Mesh> }
    const innerRef = useRef<Group>(null)
    const outerRef = useRef<Group>(null)
    const spring = useMemo(() => new QuaternionSpring(random.integer(90, 110), random.integer(2, 4)), [])

    const flash = useMaterialSwap(innerRef, spacebitsMaterialPool)
    const bend = useBend(innerRef)

    useImperativeHandle(ref, () => ({
        bend,
        flash,
    }), [bend, flash])

    useFrame((state, delta) => {
        let player = useStore.getState().player.object

        if (!player || !Array.isArray(position)) {
            return
        }

        let radius = 2
        let maxBend = .2 // radians
        let away = _pos.set(position[0], position[1] + 1.25, position[2]).sub(player.position)
        let closeness = 1 - clamp(away.length() / radius)

        _axis.set(away.z, 0, -away.x).normalize()
        _quat.setFromAxisAngle(_axis, maxBend * closeness)

        spring.update(_quat, ndelta(delta))

        outerRef.current?.quaternion.copy(spring.current)
    })

    return (
        <group
            position={position}
            ref={outerRef}
        >
            <group
                ref={innerRef}
            >
                <mesh
                    geometry={nodes[variant].geometry}
                    material={spacebitsMaterial}
                    castShadow
                    receiveShadow
                    {...rest}
                />
            </group>
        </group>
    )
}

useGLTF.preload(treesModel)
