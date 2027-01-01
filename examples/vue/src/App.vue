<script setup lang="ts">
import { initTabs } from "@luz-ds/core";
import { onMounted, ref, useTemplateRef } from "vue";
import ThemeMode from "./ThemeMode.vue";

const view = useTemplateRef("view");
const dialog = useTemplateRef("dialog");
const name = ref("");
const saved = ref("");

// The tabs did not exist when LUZ started: start them once they are on the page
onMounted(() => initTabs(view.value!));
</script>

<template>
  <main ref="view" class="o-container">
    <h1>My app</h1>

    <nav class="luz-tabs" aria-label="Project">
      <a class="luz-tab" href="#details">Details</a>
      <a class="luz-tab" href="#danger">Delete</a>
    </nav>

    <section id="details" class="luz-tabpanel">
      <form class="form" @submit.prevent="saved = name">
        <div class="luz-field">
          <label class="luz-field__label" for="name">Project name</label>
          <input id="name" v-model="name" class="luz-input" type="text" required />
        </div>
        <button class="luz-btn luz-btn--primary" type="submit">Save changes</button>
        <p role="status">{{ saved && `Saved: ${saved}` }}</p>
      </form>
    </section>

    <section id="danger" class="luz-tabpanel">
      <button class="luz-btn luz-btn--secondary" type="button" @click="dialog?.showModal()">Delete project</button>
    </section>

    <dialog ref="dialog" aria-labelledby="delete-title">
      <h2 id="delete-title">Delete this project?</h2>
      <form method="dialog">
        <button class="luz-btn luz-btn--secondary">Cancel</button>
        <button class="luz-btn luz-btn--primary">Delete project</button>
      </form>
    </dialog>
  </main>

  <ThemeMode />
</template>
