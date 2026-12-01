import { ShaderMaterial } from "three"
import utils from "@shaders/utils.glsl"
import dithering from "@shaders/dither.glsl"
import noise from "@shaders/noise.glsl"

const vertexShader = /* glsl */`
    varying vec2 vUv;
    varying vec3 vWorldPosition;
    varying vec3 vInstanceColor;

    void main() {
        vec4 worldPosition = modelMatrix * instanceMatrix * vec4(position, 1.);

        vUv = uv;
        vWorldPosition = worldPosition.xyz;
 
        #ifdef USE_INSTANCING_COLOR
            vInstanceColor = instanceColor;
        #else
            vInstanceColor = vec3(1.);
        #endif

        gl_Position = projectionMatrix * viewMatrix * worldPosition;
    }
`

const fragmentShader = /* glsl */`
    #include <common>

    varying vec2 vUv;
    varying vec3 vWorldPosition;
    varying vec3 vInstanceColor;

    ${utils}
    ${noise}
    ${dithering}

    void main() { 
        float fade = smoothstep(.0, .7, vUv.x);
        int c = ditherStep(gl_FragCoord.xy, fade, 2., 1.);

        if (c == 0) {
            discard;
        }

        gl_FragColor = vec4(vInstanceColor, 1.);
    }
`

export class BulletMaterial extends ShaderMaterial {
    toneMapped = false

    constructor() {
        super({
            vertexShader,
            fragmentShader,
        })
    }
}
