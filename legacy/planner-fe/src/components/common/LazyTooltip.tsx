import React, { cloneElement, useState } from 'react';
import { Tooltip } from 'antd';
import type { TooltipProps } from 'antd';

type Props = Omit<TooltipProps, 'open' | 'defaultOpen' | 'childeren'> & {
  children: React.ReactElement;
};

export const LazyTooltip = ({
  children,
  onOpenChange,
  ...tooltipProps
}: Props) => {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);

  const child = cloneElement(children, {
    onMouseEnter: (e: React.MouseEvent) => {
      setMounted(true);
      setOpen(true);
      children.props.onMouseEnter?.(e);
    },
    onMouseLeave: (e: React.MouseEvent) => {
      setOpen(false);
      children.props.onMouseLeave?.(e);
    },
  });
  if (!mounted) child;
  return (
    <Tooltip
      {...tooltipProps}
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        onOpenChange?.(next);
      }}
    >
      {child}
    </Tooltip>
  );
};
