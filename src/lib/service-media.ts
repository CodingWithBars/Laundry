const MEDIA: Record<string, { image: string; summary: string }> = {
  "wash and fold": {
    image: "/images/wash-and-fold.jpg",
    summary: "Everyday laundry washed, dried, and folded by the kilo.",
  },
  "dry clean": {
    image: "/images/dry-clean.jpg",
    summary: "Suits, dresses, and delicates cleaned and finished on hangers.",
  },
  ironing: {
    image: "/images/ironing.jpg",
    summary: "Steam press for shirts, uniforms, and household linens.",
  },
  "pickup and delivery": {
    image: "/images/pickup.jpg",
    summary: "Doorstep pickup and return for homes and nearby offices.",
  },
};

export function serviceMedia(serviceName: string) {
  return (
    MEDIA[serviceName.trim().toLowerCase()] ?? {
      image: "/images/wash-and-fold.jpg",
      summary: "Laundry service offered by the shop.",
    }
  );
}
