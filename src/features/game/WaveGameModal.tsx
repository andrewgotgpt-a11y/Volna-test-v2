import { SheetModal } from '../../components/SheetModal';
import { WaveArcadeCanvas } from './WaveArcadeCanvas';

interface WaveGameModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function WaveGameModal({ isOpen, onClose }: WaveGameModalProps) {
  if (!isOpen) {
    return null;
  }

  return (
    <SheetModal
      isOpen={isOpen}
      title="Поймай Волну"
      subtitle="Лёгкая мини-игра, чтобы скрасить ожидание заказа"
      maxWidthClass="md:max-w-lg"
      onClose={onClose}
    >
      <WaveArcadeCanvas />
    </SheetModal>
  );
}
