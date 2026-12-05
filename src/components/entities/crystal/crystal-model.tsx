import { Ref, useImperativeHandle, useRef } from "react"
import { useGLTF } from "@react-three/drei"
import { ThreeElements } from "@react-three/fiber"
import { Mesh } from "three"
import crystalsModel from "@assets/models/crystals.glb"
import { spacebitsMaterial, spacebitsMaterialPool } from "@components/entities/spacebits-material"
import { useMaterialSwap } from "@src/hooks/use-material-swap"

export enum CrystalType {
    CLUSTER_MEDIUM_A = "Crystal_Cluster_Medium_A",
    CLUSTER_MEDIUM_B = "Crystal_Cluster_Medium_B",
    OUTCROP_ARCH = "Crystal_Outcrop_Arch",
    SPIRE_LARGE = "Crystal_Spire_Large",
    WALL_SEGMENT_A = "Crystal_Wall_Segment_A",
    WALL_SEGMENT_B = "Crystal_Wall_Segment_B",
}

export const crystalVariants = Object.entries(CrystalType)

export type CrystalModelRef = {
    flash: () => void
}

type CrystalModelProps = {
    ref?: Ref<CrystalModelRef>
    variant: CrystalType
} & Omit<ThreeElements["mesh"], "ref">

export default function CrystalModel({ ref, variant, ...rest }: CrystalModelProps) {
    const { nodes } = useGLTF(crystalsModel) as unknown as { nodes: Record<CrystalType, Mesh> }
    const meshRef = useRef<Mesh>(null)
    const flash = useMaterialSwap(meshRef, spacebitsMaterialPool)

    useImperativeHandle(ref, () => ({ flash }), [flash])

    return (
        <mesh
            ref={meshRef}
            geometry={nodes[variant].geometry}
            material={spacebitsMaterial}
            castShadow
            receiveShadow
            dispose={null}
            {...rest}
        />
    )
}

useGLTF.preload(crystalsModel)
