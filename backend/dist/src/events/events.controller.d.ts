import { EventsService } from './events.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
export declare class EventsController {
    private readonly eventsService;
    constructor(eventsService: EventsService);
    getReasons(): import("./dto/create-event.dto").DowntimeReason[];
    getTimeUsage(): import("./dto/create-event.dto").TimeUsage[];
    create(dto: CreateEventDto, req: any): Promise<import("./entities/event.entity").EventEntity>;
    findAll(): Promise<import("./entities/event.entity").EventEntity[]>;
    findOne(id: string): Promise<import("./entities/event.entity").EventEntity>;
    update(id: string, dto: UpdateEventDto): Promise<import("./entities/event.entity").EventEntity>;
    remove(id: string): Promise<void>;
}
