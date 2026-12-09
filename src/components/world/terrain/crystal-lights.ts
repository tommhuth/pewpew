import { Color, Vector3 } from "three"
import { damp } from "three/src/math/MathUtils.js"
import LoopCounter from "@lib/helpers/loop-counter"
import { Tuple3 } from "@src/types/global"

const crystalPalette = [
    "#fff",
    "#fdf005",
    "#b9d240",
    "#2f8f7a",
    "#163183",
].map(i => new Color(i).convertLinearToSRGB())

const crystalLightCount = 16
const crystalFadeSpeed = .5
const crystalLightIndex = new LoopCounter(crystalLightCount)

export const crystalPaletteUniform = { value: crystalPalette }
export const crystalLightsUniform = {
    value: Array.from({ length: crystalLightCount }).map(() => ({
        position: new Vector3(),
        radius: 0,
        strength: 0,
        // js only, held while set, fades out once released
        owner: null as string | null,
    }))
}

// returns the release, so it can be returned straight from a useEffect
export function addCrystalLight(id: string, position: Tuple3, radius: number) {
    const light = crystalLightsUniform.value[crystalLightIndex.next()]

    light.owner = id
    light.position.set(...position)
    light.radius = radius
    light.strength = 1

    return () => clearCrystalLight(id)
}

export function clearCrystalLight(id: string) {
    for (const light of crystalLightsUniform.value) {
        if (light.owner === id) {
            light.owner = null
        }
    }
}

export function updateCrystalLights(delta: number) {
    for (let i = 0; i < crystalLightCount; i++) {
        let light = crystalLightsUniform.value[i]

        if (light.owner || light.strength === 0) {
            continue
        }

        light.strength = damp(light.strength, 0, crystalFadeSpeed, delta)

        if (light.strength < .01) {
            light.strength = 0
        }
    }
}

export const crystalLightsChunk = /* glsl */`
    struct CrystalLight {
        vec3 position;
        float radius;
        float strength;
    };

    #define CRYSTAL_LIGHT_COUNT ${crystalLightCount}

    uniform CrystalLight uCrystalLights[CRYSTAL_LIGHT_COUNT];

    #define CRYSTAL_PALETTE_SIZE ${crystalPalette.length}
    uniform vec3 uCrystalPalette[CRYSTAL_PALETTE_SIZE];

    void applyCrystalLights(vec3 position, float time) {
        float litCrystal = 0.;
        float n = noise(position * .75 + time * .5);

        for (int i = 0; i < CRYSTAL_LIGHT_COUNT; i++){
            CrystalLight crystalLight = uCrystalLights[i];

            // free slot, also keeps the divide below safe
            if (crystalLight.strength <= 0. || crystalLight.radius <= 0.) {
                continue;
            }

            float dist = 1. - clamp(length(crystalLight.position - position) / crystalLight.radius, 0., 1.);

            litCrystal = max(litCrystal, mix(dist * n, 1., smoothstep(.5, 1., dist)) * crystalLight.strength);
        }

        int crystalStep = ditherStep(gl_FragCoord.xy, litCrystal, float(CRYSTAL_PALETTE_SIZE + 1), .85);

        if (crystalStep > 0) {
            gl_FragColor.rgb = uCrystalPalette[CRYSTAL_PALETTE_SIZE - crystalStep];
        }
    }
`
