<template lang="pug" src="./index.pug"></template>

<script>
import PageSections from '~/components/page-sections'
import { setJSONData, setMeta } from '~/resources/utils'

export default {
  transition: 'fade',
  components: {
    PageSections
  },
  data () {
    return {
      props: {}
    }
  },
  // eslint-disable-next-line require-await
  async asyncData () {
    const props = setJSONData('commercial-drone-cleaning-boston-west-newton-ma')
    return { props }
  },
  head () {
    // Drone cleaning is temporarily paused: the page stays deployed so it can
    // be restored, but is kept out of the index, nav, sitemap and llms.txt.
    return setMeta(this.props, this.$route.path, { noindex: true })
  }
}
</script>
