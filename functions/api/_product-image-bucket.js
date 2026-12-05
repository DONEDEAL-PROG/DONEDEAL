export function productImageBucket(request, env) {
  const preview = new URL(request.url).hostname === 'feature-admin-device-workflo.donedeal-51i.pages.dev';
  return preview ? env.DEVICE_PREVIEW_IMAGES : env.IMAGES;
}
