import {
  BookOpen,
  CalendarClock,
  CalendarOff,
  ClipboardCheck,
  FileText,
  MapPin,
  Megaphone,
  Presentation,
  UserX,
  Users,
} from 'lucide-react';
import { CalendarBadgeType } from '../../utils/calendar';

export function renderBadgeIcon(type: CalendarBadgeType, className = 'w-3.5 h-3.5') {
  switch (type) {
    case 'prova':
    case 'teste':
      return <ClipboardCheck className={className} aria-hidden="true" />;
    case 'trabalho':
      return <FileText className={className} aria-hidden="true" />;
    case 'trabalho_grupo':
      return <Users className={className} aria-hidden="true" />;
    case 'seminario':
    case 'apresentacao':
      return <Presentation className={className} aria-hidden="true" />;
    case 'sem_aula':
    case 'feriado':
      return <CalendarOff className={className} aria-hidden="true" />;
    case 'mudanca_sala':
      return <MapPin className={className} aria-hidden="true" />;
    case 'aviso':
      return <Megaphone className={className} aria-hidden="true" />;
    case 'falta':
      return <UserX className={className} aria-hidden="true" />;
    case 'programada':
      return <CalendarClock className={className} aria-hidden="true" />;
    case 'aula':
    default:
      return <BookOpen className={className} aria-hidden="true" />;
  }
}
