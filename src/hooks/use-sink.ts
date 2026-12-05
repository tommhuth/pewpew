import { useCallback, useMemo, useRef } from "react"
import { useFrame } from "@react-three/fiber"
import { Group } from "three"
import { damp } from "three/src/math/MathUtils.js"
import { ndelta } from "@lib/helpers/utils"

// damps the group down by depth once started, done fires once when its under
export function useSink(depth: number) {
    const ref = useRef<Group>(null)
    const state = useMemo(() => ({
        active: false,
        target: 0,
        done: () => { },
    }), [])

    useFrame((_, delta) => {
        const group = ref.current

        if (!state.active || !group) {
            return
        }

        group.position.y = damp(group.position.y, state.target, 3, ndelta(delta))

        if (group.position.y - state.target < .05) {
            state.active = false
            state.done()
        }
    })

    const start = useCallback((done: () => void) => {
        if (!ref.current || state.active) {
            return
        }

        state.active = true
        state.target = ref.current.position.y - depth
        state.done = done
    }, [depth, state])

    return [ref, start] as const
}
