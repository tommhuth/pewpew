import { Vector3 } from "three"
import random from "@huth/random"
import { damp } from "three/src/math/MathUtils.js"
import LoopCounter from "@lib/helpers/loop-counter"
import { Tuple3 } from "@src/types/global"

interface ExplosionShockwaveUniform {
    value: {
        position: Vector3
        radius: number
        targetRadius: number
        time: number
        lifetime: number
        opacity: number
    }[]
}

const shockwaveCount = 15
const shockwaveIndex = new LoopCounter(shockwaveCount)

export const shockwavesUniform: ExplosionShockwaveUniform = {
    value: Array.from({ length: shockwaveCount }).map(() => ({
        radius: 0,
        targetRadius: 0,
        time: 0,
        lifetime: 1,
        opacity: 0,
        position: new Vector3()
    }))
}

export function createTerrainShockwave(position: Tuple3, radius: number) {
    let wave = shockwavesUniform.value[shockwaveIndex.next()]
    let time = random.integer(400, 600)

    wave.position.set(...position)
    wave.radius = radius * .25
    wave.targetRadius = radius
    wave.time = time
    wave.lifetime = time
}

export function updateShockwaves(delta: number) {
    for (let i = 0; i < shockwavesUniform.value.length; i++) {
        let wave = shockwavesUniform.value[i]

        wave.radius = damp(wave.radius, wave.targetRadius, 4, delta)
        wave.time = Math.max(wave.time - delta * 1000, 0)
        wave.opacity = wave.time / wave.lifetime
    }
}

// needs ditherStep and noise
export const shockwavesChunk = /* glsl */`
    struct ExplosionShockwave {
        vec3 position;
        float radius;
        float opacity;
    };

    uniform ExplosionShockwave uExplosionShockwaves[${shockwaveCount}];

    void applyShockwaves(vec3 position) {
        for (int i = 0; i < ${shockwaveCount}; i++){
            ExplosionShockwave wave = uExplosionShockwaves[i];

            float dist = length(position - wave.position);
            float band = 1.25;
            float circ = smoothstep(wave.radius - band, wave.radius, dist)
                * step(dist, wave.radius);
            float faded = circ
                * smoothstep(0., .5, wave.opacity)
                * mix(noise(position), 1., circ);
            int dithered = ditherStep(gl_FragCoord.xy, faded, 2., 1.);

            if (dithered == 1){
                gl_FragColor.rgb = vec3(1.);
                break;
            }
        }
    }
`
