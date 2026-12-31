import { defineComponent, PropType } from 'vue'
import { prefixCls } from '../constant'
import { voidFn } from '../utils'
import { MouseEventHandler } from '../types'

import { SvgIcon } from './svg-icon'

export const Toolbar = defineComponent({
  name: 'Toolbar',
  props: {
    zoomIn: {
      type: Function as PropType<MouseEventHandler>,
      default: voidFn
    },
    zoomOut: {
      type: Function as PropType<MouseEventHandler>,
      default: voidFn
    },
    rotateLeft: {
      type: Function as PropType<MouseEventHandler>,
      default: voidFn
    },
    rotateRight: {
      type: Function as PropType<MouseEventHandler>,
      default: voidFn
    },
    resize: {
      type: Function as PropType<MouseEventHandler>,
      default: voidFn
    },
    rotateDisabled: {
      type: Boolean,
      default: false
    },
    zoomDisabled: {
      type: Boolean,
      default: false
    }
  },
  setup(props) {
    return () => {
      return (
        <div class={`${prefixCls}-toolbar`}>
          {!props.zoomDisabled && (
            <>
              <button
                type="button"
                aria-label="Zoom in"
                class="toolbar-btn toolbar-btn__zoomin"
                onClick={props.zoomIn}
              >
                <SvgIcon type="zoomin" />
              </button>

              <button
                type="button"
                aria-label="Zoom out"
                class="toolbar-btn toolbar-btn__zoomout"
                onClick={props.zoomOut}
              >
                <SvgIcon type="zoomout" />
              </button>
            </>
          )}

          <button
            type="button"
            aria-label="Resize image"
            class="toolbar-btn toolbar-btn__resize"
            onClick={props.resize}
          >
            <SvgIcon type="resize" />
          </button>
          {!props.rotateDisabled && (
            <>
              <button
                type="button"
                aria-label="Rotate image left"
                class="toolbar-btn toolbar-btn__rotate"
                onClick={props.rotateLeft}
              >
                <SvgIcon type="rotate-left" />
              </button>

              <button
                type="button"
                aria-label="Rotate image right"
                class="toolbar-btn toolbar-btn__rotate"
                onClick={props.rotateRight}
              >
                <SvgIcon type="rotate-right" />
              </button>
            </>
          )}
        </div>
      )
    }
  }
})
