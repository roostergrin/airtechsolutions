<template lang="pug" src="./index.pug"></template>

<script>
import BaseIcon from '~/components/base/base-icon/base-icon'

export default {
  components: {
    BaseIcon
  },
  props: {
    pageCount: {
      type: Number,
      default: 0
    },
    // Listing path, e.g. /blog. Page 1 is the listing itself and later pages
    // are /blog/page/N. Links are built from this path, not $route.name: on
    // /blog the route has no page param, so name-based links all pointed back
    // to /blog and the pagination did nothing.
    basePath: {
      type: String,
      default: '/blog'
    }
  },
  computed: {
    currentPage () {
      return Number(this.$route.params.page) || 1
    }
  },
  methods: {
    pagePath (num) {
      const page = Math.min(Math.max(num, 1), this.pageCount)
      return page === 1 ? this.basePath : `${this.basePath}/page/${page}`
    }
  }
}
</script>

<style lang="sass" src="./index.sass"></style>
