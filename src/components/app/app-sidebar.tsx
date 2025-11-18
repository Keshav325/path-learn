
'use client';

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from '@/components/ui/sidebar';
import type { Contact } from '@/lib/types';
import { Share2, AlertTriangle } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Button } from '../ui/button';
import { cn } from '@/lib/utils';
import { PlaceHolderImages } from '@/lib/placeholder-images';
  

type AppSidebarProps = {
  contacts: Contact[];
  selectedContact?: Contact;
  onContactSelect: (contact?: Contact) => void;
  isSafe: boolean;
  onSafetyChange: (isSafe: boolean) => void;
};

export function AppSidebar({
  contacts,
  selectedContact,
  onContactSelect,
  isSafe,
  onSafetyChange,
}: AppSidebarProps) {

  const userAvatar = PlaceHolderImages.find(p => p.id === "user-avatar-main")?.imageUrl;

  return (
    <Sidebar>
      <SidebarHeader>
        <div className="flex items-center gap-3">
          <Avatar className="h-12 w-12">
            <AvatarImage
              src={userAvatar}
              alt="User"
              data-ai-hint="person nature"
            />
            <AvatarFallback>U</AvatarFallback>
          </Avatar>
          <div className="flex flex-col">
            <span className="font-semibold">User</span>
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'text-xs',
                  isSafe ? 'text-muted-foreground' : 'text-destructive font-medium'
                )}
              >
                Status: {isSafe ? 'Safe' : 'Unsafe'}
              </span>
              <Button
                size="icon"
                variant="ghost"
                className="h-6 w-6"
                onClick={() => onSafetyChange(!isSafe)}
              >
                <AlertTriangle
                  className={cn(
                    'h-4 w-4',
                    isSafe ? 'text-muted-foreground' : 'text-destructive'
                  )}
                />
              </Button>
            </div>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="flex items-center gap-2">
            <Share2 />
            <span>Emergency Contacts</span>
          </SidebarGroupLabel>
          <SidebarMenu>
            {contacts.map((contact) => (
              <SidebarMenuItem key={contact.id}>
                <SidebarMenuButton
                  onClick={() => onContactSelect(contact)}
                  isActive={selectedContact?.id === contact.id}
                  tooltip={{
                    children: (
                      <>
                        {contact.name}
                        {contact.sharing && (
                          <span className="ml-2 rounded-full bg-green-500 px-2 py-0.5 text-xs text-white">
                            Sharing
                          </span>
                        )}
                      </>
                    ),
                  }}
                >
                  <Avatar className="h-7 w-7">
                    <AvatarImage src={contact.avatar} alt={contact.name} />
                    <AvatarFallback>
                      {contact.name.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <span>{contact.name}</span>
                  {contact.sharing && (
                    <div className="ml-auto h-2 w-2 rounded-full bg-green-500" />
                  )}
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
        <SidebarSeparator />
      </SidebarContent>
    </Sidebar>
  );
}
