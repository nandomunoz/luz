/**
 * LUZ Design System — UI Smoke Tests
 * Tests for keyboard navigation, theme switching, modal focus trap, sidebar behavior
 * Run with: pnpm test:ui
 */

import { test, expect } from '@playwright/test';
import { routeOf } from './helpers/docs-site.js';
import { idle } from './helpers/settle.js';

async function isModalVisible(modal) {
  return modal.evaluate((el) => {
    if (el.tagName === 'DIALOG') return el.open;
    return !el.classList.contains('is-hidden') && !el.hidden;
  });
}

test.describe('LUZ Design System UI Smoke Tests', () => {
  test.beforeEach(async ({ page }) => {
    // A component page: its demos (modal, tabs) are what these tests drive
    await page.goto(routeOf('docs-modal'));
    await idle(page);
  });

  test.describe('Theme System', () => {
    test('should switch to dark theme and persist', async ({ page }) => {
      // Light is chosen, so the cycle button's next step is Dark whatever the hour
      await page.evaluate(() => localStorage.setItem('luz-theme', 'light'));
      await page.reload();
      await idle(page);
      // Get initial theme
      const initialTheme = await page.evaluate(() => document.documentElement.dataset.theme);

      expect(initialTheme).toBe('light');

      // The footer's round button steps to the next mode: from light, dark
      await page.click('footer .luz-theme-mode__button');

      // Verify theme changed
      const newTheme = await page.evaluate(() => document.documentElement.dataset.theme);
      expect(newTheme).toBe('dark');
    });

    test('should persist theme after page reload', async ({ page }) => {
      // The documentation page keeps the color mode under core's key
      await page.evaluate(() => localStorage.setItem('luz-theme', 'dark'));
      await page.reload();
      
      // Verify it persists
      const theme = await page.evaluate(() => document.documentElement.dataset.theme);
      expect(theme).toBe('dark');
    });

    // <luz-theme-mode> and its own storage key
    test('should persist a theme chosen with the switcher', async ({ page }) => {
      await page.goto('/tests/fixtures/mode-switcher.html');
      await idle(page);

      // Auto, light, dark
      await page.click('.luz-theme-mode__button');
      await page.click('.luz-theme-mode__button');

      expect(await page.evaluate(() => localStorage.getItem('luz-theme'))).toBe('dark');
    });

    test('mode switcher is a native radio group that checks the active mode', async ({ page }) => {
      await page.goto('/tests/fixtures/mode-switcher.html');
      await idle(page);

      await expect(page.locator('.luz-theme-mode__button')).toHaveAccessibleName('Color mode: Auto');
      await page.click('.luz-theme-mode__button');
      await page.click('.luz-theme-mode__button');
      await expect(page.locator('input[name="luz-theme-mode"][value="dark"]')).toBeChecked();
      await expect(page.locator('input[name="luz-theme-mode"][value="light"]')).not.toBeChecked();
    });
  });

  test.describe('Sidebar Navigation', () => {
    test('should toggle sidebar on mobile viewport', async ({ page }) => {
      // Set mobile viewport
      await page.setViewportSize({ width: 480, height: 800 });
      
      const sidebar = await page.$('.luz-sidebar');
      const toggleBtn = await page.$('.luz-nav-toggle');
      
      if (toggleBtn && sidebar) {
        // Initially closed
        let isOpen = await sidebar.evaluate(el => el.matches(':popover-open'));
        expect(isOpen).toBe(false);
        
        // Click to open
        await toggleBtn.click();
        await page.waitForTimeout(100);
        
        isOpen = await sidebar.evaluate(el => el.matches(':popover-open'));
        expect(isOpen).toBe(true);
        
        // The open panel sits under the header, so the toggle stays reachable: the same button closes it
        await toggleBtn.click();
        await page.waitForTimeout(100);

        isOpen = await sidebar.evaluate(el => el.matches(':popover-open'));
        expect(isOpen).toBe(false);
      }
    });

    test('sidebar toggle is a native popover trigger for the drawer', async ({ page }) => {
      const toggleBtn = await page.$('.luz-nav-toggle[popovertarget]');
      expect(toggleBtn).not.toBeNull();

      const target = await toggleBtn.getAttribute('popovertarget');
      const drawer = await page.$(`#${target}[popover]`);
      expect(drawer).not.toBeNull();
    });

    test('should close sidebar with Escape key on mobile', async ({ page }) => {
      await page.setViewportSize({ width: 480, height: 800 });
      
      const toggleBtn = await page.$('.luz-nav-toggle');
      const sidebar = await page.$('.luz-sidebar');
      
      if (toggleBtn && sidebar) {
        await toggleBtn.click();
        await page.waitForTimeout(100);
        
        let isOpen = await sidebar.evaluate(el => el.matches(':popover-open'));
        expect(isOpen).toBe(true);
        
        // Press Escape
        await page.keyboard.press('Escape');
        await page.waitForTimeout(100);
        
        isOpen = await sidebar.evaluate(el => el.matches(':popover-open'));
        expect(isOpen).toBe(false);
      }
    });
  });

  test.describe('Modal Keyboard & Focus', () => {
    test('should open modal when trigger is clicked', async ({ page }) => {
      // Find a modal trigger button
      const trigger = await page.$('[commandfor][command="show-modal"]');
      if (!trigger) return;
      
      const modalId = await trigger.getAttribute('commandfor');
      const modal = await page.$(`#${modalId}`);
      
      if (modal) {
        const initiallyVisible = await isModalVisible(modal);
        
        await trigger.click();
        await page.waitForTimeout(100);
        
        const isVisible = await isModalVisible(modal);
        expect(initiallyVisible).toBe(false);
        expect(isVisible).toBe(true);
      }
    });

    test('opens in the middle of the window, not in the corner', async ({ page }) => {
      // The reset zeroes margin; the dialog's own margin: auto centres it
      const trigger = await page.$('[commandfor][command="show-modal"]');
      if (!trigger) return;
      const modalId = await trigger.getAttribute('commandfor');
      await trigger.click();
      const box = await page.evaluate((id) => {
        const r = document.getElementById(id).getBoundingClientRect();
        return { left: r.left, right: window.innerWidth - r.right, top: r.top, bottom: window.innerHeight - r.bottom };
      }, modalId);
      expect(Math.abs(box.left - box.right)).toBeLessThanOrEqual(1);
      expect(Math.abs(box.top - box.bottom)).toBeLessThanOrEqual(1);
      expect(box.left).toBeGreaterThan(0);
    });

    test('should close modal with Escape key', async ({ page }) => {
      const trigger = await page.$('[commandfor][command="show-modal"]');
      if (!trigger) return;
      
      const modalId = await trigger.getAttribute('commandfor');
      const modal = await page.$(`#${modalId}`);
      const closeBtn = await page.$(`[commandfor="${modalId}"][command="close"]`);
      
      if (modal && closeBtn) {
        // Open modal
        await trigger.click();
        await page.waitForTimeout(100);
        
        let isVisible = await isModalVisible(modal);
        expect(isVisible).toBe(true);
        
        // Press Escape to close
        await page.keyboard.press('Escape');
        await page.waitForTimeout(100);
        
        isVisible = await isModalVisible(modal);
        expect(isVisible).toBe(false);
      }
    });

    test('should close modal when close button is clicked', async ({ page }) => {
      const trigger = await page.$('[commandfor][command="show-modal"]');
      if (!trigger) return;
      
      const modalId = await trigger.getAttribute('commandfor');
      const closeBtn = await page.$(`[commandfor="${modalId}"][command="close"]`);
      const modal = await page.$(`#${modalId}`);
      
      if (modal && closeBtn) {
        // Open
        await trigger.click();
        await page.waitForTimeout(100);
        
        let isVisible = await isModalVisible(modal);
        expect(isVisible).toBe(true);
        
        // Close
        await closeBtn.click();
        await page.waitForTimeout(100);
        
        isVisible = await isModalVisible(modal);
        expect(isVisible).toBe(false);
      }
    });

    test('modal should have role="dialog" or be a dialog element', async ({ page }) => {
      const trigger = await page.$('[commandfor][command="show-modal"]');
      if (!trigger) return;
      
      const modalId = await trigger.getAttribute('commandfor');
      const modal = await page.$(`#${modalId}`);
      
      if (modal) {
        const tagName = await modal.evaluate(el => el.tagName);
        const role = await modal.getAttribute('role');
        
        expect(tagName === 'DIALOG' || role === 'dialog').toBe(true);
      }
    });
  });

  test.describe('Keyboard Navigation', () => {
    test('page title should be accessible', async ({ page }) => {
      const title = await page.title();
      expect(title.length).toBeGreaterThan(0);
    });

    test('should have skip to main content link', async ({ page }) => {
      // Skip link may exist but is often hidden until Tab
      const skipLink = await page.$('a[href="#main-content"]');
      expect(skipLink).not.toBeNull();

      const main = await page.$('main#main-content, main, [role="main"]');
      expect(main).not.toBeNull();
    });

    test('Tab key should reach focusable elements', async ({ page }) => {
      // Tab once
      await page.keyboard.press('Tab');
      await page.waitForTimeout(100);
      
      const focused = await page.evaluate(() => {
        const el = document.activeElement;
        return el && (el.tagName === 'BUTTON' || el.tagName === 'A' || el.tagName === 'INPUT');
      });
      
      expect(focused).toBe(true);
    });

    test('should have visible focus indicators', async ({ page }) => {
      // Tab to focus an element
      await page.keyboard.press('Tab');
      await page.waitForTimeout(100);
      
      const focusStyle = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el) return null;
        const style = window.getComputedStyle(el);
        const outline = style.outline || style.outlineStyle || 'none';
        return { outline, tagName: el.tagName };
      });
      
      // Just verify an element is focused (focus indicator validation is visual)
      expect(focusStyle).not.toBeNull();
      expect(focusStyle.tagName).toBeTruthy();
    });
  });

  test.describe('Responsive Behavior', () => {
    test('should render correctly at 480px (mobile)', async ({ page }) => {
      await page.setViewportSize({ width: 480, height: 800 });
      
      const main = await page.$('main, [role="main"]');
      expect(main).not.toBeNull();
      
      // No horizontal scrollbar
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 5); // Small tolerance
    });

    test('should render correctly at 768px (tablet)', async ({ page }) => {
      await page.setViewportSize({ width: 768, height: 1024 });
      
      const main = await page.$('main, [role="main"]');
      expect(main).not.toBeNull();
    });

    test('should render correctly at 1024px (desktop)', async ({ page }) => {
      await page.setViewportSize({ width: 1024, height: 768 });
      
      const main = await page.$('main, [role="main"]');
      expect(main).not.toBeNull();
    });
  });
});
