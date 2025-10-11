"use client";
import React, { useMemo, useState } from "react";
import { Layout, Menu, Grid, Button, Drawer, Typography } from "antd";
import { TeamOutlined, UserOutlined, KeyOutlined, BarChartOutlined, MenuOutlined, BookOutlined } from "@ant-design/icons";
import { usePathname, useRouter } from "next/navigation";

const { Header, Sider, Content } = Layout;
const { useBreakpoint } = Grid;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const screens = useBreakpoint();
  const isDesktop = screens.md; // md 及以上显示侧边栏
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const items = useMemo(
    () => [
      { key: "/admin/agents", icon: <TeamOutlined />, label: "代理管理" },
      { key: "/admin/users", icon: <UserOutlined />, label: "用户管理" },
      { key: "/admin/codes", icon: <KeyOutlined />, label: "激活码检索" },
      { key: "/admin/exam-questions", icon: <BookOutlined />, label: "题库管理" },
      { key: "/admin/stats", icon: <BarChartOutlined />, label: "统计看板" },
    ],
    []
  );

  const selectedKeys = useMemo(() => {
    const match = items
      .map((i) => i.key)
      .sort((a, b) => b.length - a.length)
      .find((k) => pathname?.startsWith(k));
    return match ? [match] : ["/admin/agents"];
  }, [pathname, items]);

  const onMenuClick = ({ key }: { key: string }) => {
    setOpen(false);
    router.push(key);
  };

  return (
    <Layout style={{ minHeight: "100vh" }}>
      {isDesktop ? (
        <Sider theme="light" width={220} style={{ borderRight: "1px solid #f0f0f0" }}>
          <div style={{ height: 56, display: "flex", alignItems: "center", padding: "0 16px", fontWeight: 600 }}>
            12123 交管后台
          </div>
          <Menu mode="inline" items={items} selectedKeys={selectedKeys} onClick={onMenuClick} />
        </Sider>
      ) : (
        <>
          <Header
            style={{
              background: "#fff",
              borderBottom: "1px solid #f0f0f0",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "0 12px",
            }}
         >
            <Typography.Text strong>12123 交管后台</Typography.Text>
            <Button icon={<MenuOutlined />} onClick={() => setOpen(true)} />
          </Header>
          <Drawer
            title="导航"
            placement="left"
            open={open}
            onClose={() => setOpen(false)}
            styles={{ body: { padding: 0 } }}
          >
            <Menu mode="inline" items={items} selectedKeys={selectedKeys} onClick={onMenuClick} />
          </Drawer>
        </>
      )}
      <Layout>
        {isDesktop && (
          <Header style={{ background: "#fff", borderBottom: "1px solid #f0f0f0" }} />
        )}
        <Content style={{ padding: 16 }}>{children}</Content>
      </Layout>
    </Layout>
  );
}
