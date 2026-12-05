import { Tuple3 } from "./global"
import type { ModelType } from "@components/model"
import type { TreeType } from "@components/entities/tree/tree-model"
import type { CrystalType } from "@components/entities/crystal/crystal-model"
import type Health from "@lib/helpers/health"

export const EntityType = {
    BUILDING: "building",
    TURRET: "turret",
    TREE: "tree",
    PLANT: "plant",
    ROCKET: "rocket",
    CRYSTAL: "crystal",
} as const

export type EntityType = typeof EntityType[keyof typeof EntityType]

type EntityGroup = { id: string, position: Tuple3 }[]

interface BasePlacement {
    // from the map, only unique within its map
    id: string
    position: Tuple3
    rotation: number
    health: number
}

interface BuildingPlacement extends BasePlacement {
    type: typeof EntityType.BUILDING
    model: ModelType
    group?: EntityGroup
}

interface TurretPlacement extends BasePlacement {
    type: typeof EntityType.TURRET
    group?: EntityGroup
}

interface TreePlacement extends BasePlacement {
    type: typeof EntityType.TREE
    variant: TreeType
}

interface PlantPlacement extends BasePlacement {
    type: typeof EntityType.PLANT
    scale: number
}

interface RocketPlacement extends BasePlacement {
    type: typeof EntityType.ROCKET
}

interface CrystalPlacement extends BasePlacement {
    type: typeof EntityType.CRYSTAL
    variant: CrystalType
}

// placed by a world part, position is part local
export type EntityPlacement = BuildingPlacement | TurretPlacement | TreePlacement | PlantPlacement | RocketPlacement | CrystalPlacement

interface BaseEntity {
    id: string
    partId: string
    // editor placement id
    placementId: string
    position: Tuple3
    rotation: number
    health: Health
}

export interface BuildingEntity extends BaseEntity {
    type: typeof EntityType.BUILDING
    model: ModelType
    group?: EntityGroup
    falling?: boolean
}

export interface TurretEntity extends BaseEntity {
    type: typeof EntityType.TURRET
    group?: EntityGroup
    falling?: boolean
}

export interface TreeEntity extends BaseEntity {
    type: typeof EntityType.TREE
    variant: TreeType
}

export interface PlantEntity extends BaseEntity {
    type: typeof EntityType.PLANT
    scale: number
}

export interface RocketEntity extends BaseEntity {
    type: typeof EntityType.ROCKET
}

export interface CrystalEntity extends BaseEntity {
    type: typeof EntityType.CRYSTAL
    variant: CrystalType
}

export type Entity = BuildingEntity | TurretEntity | TreeEntity | PlantEntity | RocketEntity | CrystalEntity
