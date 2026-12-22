<script setup>
import { ref } from "vue";
const count = ref(0);
</script>

<template>
  <main>
    <h1>Vue playground</h1>
    <p>Edit src/App.vue to get started.</p>
    <button @click="count++">Count · {{ count }}</button>
  </main>
</template>
