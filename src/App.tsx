import { ConnectButton } from "@mysten/dapp-kit";
import { Box, Container, Flex, Heading, Button } from "@radix-ui/themes";
import { WalletStatus } from "./WalletStatus";
import Marketplace from "./Marketplace";
import Admin from "./Admin";
import { useState } from "react";
import "./styles/App.css";

function App() {
  const [view, setView] = useState<"wallet" | "marketplace" | "admin">(
    "wallet",
  );

  return (
    <>
      <Flex
        position="sticky"
        px="4"
        py="2"
        justify="between"
        style={{
          borderBottom: "1px solid var(--gray-a2)",
        }}
      >
        <Box>
          <Heading>dApp Starter Template</Heading>
        </Box>

        <Box>
          <Flex gap="3" align="center">
            <Button size="1" onClick={() => setView("wallet")}>
              Wallet
            </Button>
            <Button size="1" onClick={() => setView("marketplace")}>
              Marketplace
            </Button>
            <Button size="1" onClick={() => setView("admin")}>
              Admin
            </Button>
            <ConnectButton />
          </Flex>
        </Box>
      </Flex>
      <Container>
        <Container
          mt="5"
          pt="2"
          px="4"
          style={{ background: "var(--gray-a2)", minHeight: 500 }}
        >
          {view === "wallet" && <WalletStatus />}
          {view === "marketplace" && <Marketplace />}
          {view === "admin" && <Admin />}
        </Container>
      </Container>
    </>
  );
}

export default App;
