import VoiceOrderConfirmClient from "./voice-order-confirm-client";

export default async function VoiceOrderConfirmPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    return <VoiceOrderConfirmClient id={id} />;
}
