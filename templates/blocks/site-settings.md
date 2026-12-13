---
# SITE SETTINGS BLOCK (content-model.md §9.2). Blocks have no draft state: they are always published,
# so every placeholder below must be replaced and the temp list cleared before publishing.
block: site-settings
ownerName: Replace with the owner's name
siteTitle: Replace with the site title
siteDescription: Replace with the site description
resumeUrl: https://example.com/replace-with-public-phone-free-resume.pdf # Must open the public, phone-free PDF without sign-in.
previewImage: # The preview card image.
  url: https://example.com/replace-with-preview-card.jpg
  alt: Describe the preview card image. # Needed before publishing, unless decorative: true.
homeLocation: Replace with a city or region # City or region only, never an address.
reviewedNumberExceptions: [] # Phone-check matches you have reviewed. Each: { text: "4-11", note: "a score" }. Keep them current.
temp:
  - ownerName
  - siteTitle
  - siteDescription
  - resumeUrl
  - previewImage
  - homeLocation
---
