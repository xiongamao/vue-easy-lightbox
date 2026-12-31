import { mount } from '@vue/test-utils'
import { describe, expect, test } from 'vitest'
import VueEasyLightbox from '../src/index'

describe('entry', () => {
  test('default export include install()', () => {
    expect(VueEasyLightbox.install).toBeTypeOf('function')
  })
})

describe('<vue-easy-lightbox />', () => {
  const imgSrc = 'http://nothing.jpg/'

  async function getInstance() {
    const inst = await mount(VueEasyLightbox, {
      props: {
        imgs: imgSrc,
        visible: false
      }
    })
    return inst
  }

  test('visible work', async () => {
    const inst = await getInstance()

    expect(inst.find('.vel-modal').exists()).toBe(false)

    await inst.setProps({
      visible: true
    })

    expect(inst.find('.vel-modal').exists()).toBe(true)

    inst.unmount()
  })

  test('default controls are named, non-submitting buttons', async () => {
    const inst = await getInstance()
    await inst.setProps({ imgs: [imgSrc, imgSrc], visible: true })
    const buttons = inst.findAll('.vel-btns-wrapper button')
    expect(buttons).toHaveLength(8)
    for (const button of buttons) {
      expect(button.attributes('type')).toBe('button')
      expect(button.attributes('aria-label')).toBeTruthy()
    }
    const prev = inst.find('.btn__prev')
    const next = inst.find('.btn__next')
    expect(prev.attributes('aria-disabled')).toBe('true')
    await prev.trigger('click')
    expect(inst.emitted('on-prev')).toBeUndefined()
    await next.trigger('click')
    expect(inst.emitted('on-next')).toEqual([[0, 1]])
    expect(inst.get('.btn__prev').attributes('aria-disabled')).toBe('false')
    expect(inst.get('.btn__next').attributes('aria-disabled')).toBe('true')
    await inst.setProps({ loop: true })
    expect(inst.get('.btn__next').attributes('aria-disabled')).toBe('false')
    inst.unmount()
  })

  test('focus enters the preview and returns to the opener', async () => {
    const opener = document.createElement('button')
    document.body.appendChild(opener)
    const inst = mount(VueEasyLightbox, {
      attachTo: document.body,
      props: { imgs: imgSrc, visible: false }
    })
    try {
      opener.focus()
      await inst.setProps({ visible: true })
      expect(document.activeElement).toBe(inst.get('.btn__close').element)
      await inst.setProps({ visible: false })
      expect(document.activeElement).toBe(opener)
    } finally {
      inst.unmount()
      opener.remove()
    }
  })

  test('Tab wraps in both directions with a reduced toolbar', async () => {
    const inst = mount(VueEasyLightbox, {
      attachTo: document.body,
      props: {
        imgs: imgSrc,
        visible: true,
        zoomDisabled: true,
        rotateDisabled: true
      }
    })
    try {
      await inst.vm.$nextTick()
      const first = inst.get('.btn__close')
      const last = inst.get('.toolbar-btn__resize')
      // This version of happy-dom gives native buttons a tabIndex of -1.
      first.element.setAttribute('tabindex', '0')
      last.element.setAttribute('tabindex', '0')
      await first.trigger('keydown', { key: 'Tab', shiftKey: true })
      expect(document.activeElement).toBe(last.element)
      await last.trigger('keydown', { key: 'Tab' })
      expect(document.activeElement).toBe(first.element)
    } finally {
      inst.unmount()
    }
  })

  test('Should handle next/prev click correctly', async () => {
    const inst = await getInstance()

    await inst.setProps({
      imgs: [
        'http://nothing.jpg/',
        'http://nothing.jpg/',
        'http://nothing.jpg/'
      ],
      index: 1
    })
    await inst.setProps({ visible: true })

    const nextBtn = inst.find('.btn__next')
    const prevBtn = inst.find('.btn__prev')
    await nextBtn.trigger('click')

    expect(inst.emitted()).toHaveProperty('on-next')
    expect(inst.emitted()).toHaveProperty('on-next-click')
    expect(inst.emitted()).toHaveProperty('on-index-change')
    expect(inst.emitted()['on-next'][0]).toEqual([1, 2])
    expect(inst.emitted()['on-index-change'][0]).toEqual([1, 2])

    await prevBtn.trigger('click')

    expect(inst.emitted()).toHaveProperty('on-prev')
    expect(inst.emitted()).toHaveProperty('on-prev-click')
    expect(inst.emitted()).toHaveProperty('on-index-change')
    expect(inst.emitted()['on-prev'][0]).toEqual([2, 1])
    expect(inst.emitted()['on-index-change'][1]).toEqual([2, 1])

    inst.unmount()
  })

  test(`Should emit 'hide' on mask click`, async () => {
    const inst = await mount(VueEasyLightbox, {
      props: {
        imgs: imgSrc,
        visible: true
      }
    })
    const maskWrapper = inst.find('.vel-modal')
    await maskWrapper.trigger('click')

    expect(inst.emitted()).toHaveProperty('hide')

    inst.unmount()
  })

  /**
   * TODO: no idea...
   * seems
   *
   * */

  // test('on error / loading', () => {
  // })
})
